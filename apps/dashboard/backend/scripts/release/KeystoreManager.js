const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Rutas canónicas
function findProjectRoot(startDir) {
  let cur = startDir;
  while (cur && cur !== path.parse(cur).root) {
    if (fs.existsSync(path.join(cur, 'package.json')) && (fs.existsSync(path.join(cur, 'backend')) || fs.existsSync(path.join(cur, 'frontend')))) {
      return cur;
    }
    cur = path.dirname(cur);
  }
  return path.resolve(__dirname, '../../../');
}

const ROOT_DIR = findProjectRoot(__dirname);
const KEYSTORE_DIR = path.join(ROOT_DIR, '.keystore');
const KEYSTORE_FILE = path.join(KEYSTORE_DIR, 'release.keystore.json');
const PUBLIC_KEY_ROOT = path.join(ROOT_DIR, 'release.public.pem');
const PUBLIC_KEY_BACKEND = path.join(ROOT_DIR, 'backend/src/infrastructure/config/release.public.pem');

const DEFAULT_AUTHOR = 'Ricardo Alonso Rodriguez Malaver';
const DEFAULT_ORG = 'Somos Perú - Dirección Electoral Lima Metropolitana';

/**
 * Deriva una clave criptográfica de 256 bits a partir de una contraseña utilizando PBKDF2
 */
function deriveKey(passphrase, salt) {
  return crypto.pbkdf2Sync(passphrase, salt, 100000, 32, 'sha512');
}

/**
 * Calcula la huella digital SHA-256 de una clave pública en formato PEM
 */
function calculateFingerprint(publicKeyPem) {
  const der = crypto.createPublicKey(publicKeyPem).export({ type: 'spki', format: 'der' });
  const hash = crypto.createHash('sha256').update(der).digest('hex').toUpperCase();
  return hash.match(/.{1,2}/g).join(':');
}

/**
 * Clase principal de Gestión de Almacén de Claves (Keystore Management)
 */
class KeystoreManager {
  /**
   * Resuelve la contraseña del keystore desde env o argumentos
   */
  static resolvePassphrase(customPassphrase = null) {
    if (customPassphrase) return customPassphrase;
    if (process.env.RELEASE_KEYSTORE_PASSWORD) {
      return process.env.RELEASE_KEYSTORE_PASSWORD;
    }
    return 'somos_peru_2026_default_keystore_passphrase_dev';
  }

  /**
   * Inicializa o regenera un par de claves RSA 4096 y las almacena cifradas con AES-256-GCM + PBKDF2
   */
  static initKeystore({ passphrase, author = DEFAULT_AUTHOR, org = DEFAULT_ORG, force = false } = {}) {
    const finalPass = this.resolvePassphrase(passphrase);

    if (fs.existsSync(KEYSTORE_FILE) && !force) {
      throw new Error(`El almacén de claves ya existe en: ${KEYSTORE_FILE}. Use '--force' para regenerar.`);
    }

    if (!fs.existsSync(KEYSTORE_DIR)) {
      fs.mkdirSync(KEYSTORE_DIR, { recursive: true });
    }

    // 1. Generación de par de claves RSA 4096-bit
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 4096,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });

    // 2. Cifrado simétrico de clave privada con AES-256-GCM + PBKDF2
    const salt = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);
    const derivedKey = deriveKey(finalPass, salt);

    const cipher = crypto.createCipheriv('aes-256-gcm', derivedKey, iv);
    let encryptedPrivateKey = cipher.update(privateKey, 'utf8', 'base64');
    encryptedPrivateKey += cipher.final('base64');
    const authTag = cipher.getAuthTag();

    const fingerprint = calculateFingerprint(publicKey);

    // 3. Estructura del Keystore Seguro
    const keystoreData = {
      format: 'APP-RELEASE-KEYSTORE-V1',
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA512',
      kdfIterations: 100000,
      metadata: {
        author,
        organization: org,
        keyType: 'RSA-4096-PSS',
        fingerprint,
        createdAt: new Date().toISOString()
      },
      crypto: {
        salt: salt.toString('base64'),
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        encryptedPrivateKey
      },
      publicKey
    };

    fs.writeFileSync(KEYSTORE_FILE, JSON.stringify(keystoreData, null, 2), 'utf8');

    // 4. Exportar clave pública transparente para verificación descentralizada
    fs.writeFileSync(PUBLIC_KEY_ROOT, publicKey, 'utf8');
    const backendConfigDir = path.dirname(PUBLIC_KEY_BACKEND);
    if (!fs.existsSync(backendConfigDir)) {
      fs.mkdirSync(backendConfigDir, { recursive: true });
    }
    fs.writeFileSync(PUBLIC_KEY_BACKEND, publicKey, 'utf8');

    return {
      success: true,
      keystorePath: KEYSTORE_FILE,
      fingerprint,
      publicKeyPath: PUBLIC_KEY_ROOT,
      author,
      createdAt: keystoreData.metadata.createdAt
    };
  }

  /**
   * Carga y descifra la clave privada utilizando la contraseña
   */
  static loadPrivateKey(passphrase = null) {
    if (!fs.existsSync(KEYSTORE_FILE)) {
      throw new Error(`Keystore no encontrado en ${KEYSTORE_FILE}. Ejecute primero 'npm run keystore:init'.`);
    }

    const finalPass = this.resolvePassphrase(passphrase);
    const rawData = fs.readFileSync(KEYSTORE_FILE, 'utf8');
    const keystore = JSON.parse(rawData);

    const salt = Buffer.from(keystore.crypto.salt, 'base64');
    const iv = Buffer.from(keystore.crypto.iv, 'base64');
    const authTag = Buffer.from(keystore.crypto.authTag, 'base64');
    const derivedKey = deriveKey(finalPass, salt);

    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', derivedKey, iv);
      decipher.setAuthTag(authTag);
      let privateKey = decipher.update(keystore.crypto.encryptedPrivateKey, 'base64', 'utf8');
      privateKey += decipher.final('utf8');
      return {
        privateKey,
        metadata: keystore.metadata,
        publicKey: keystore.publicKey
      };
    } catch {
      throw new Error('Contraseña del Keystore incorrecta o archivo de claves corrupto.');
    }
  }

  /**
   * Carga la clave pública disponible
   */
  static loadPublicKey() {
    if (fs.existsSync(PUBLIC_KEY_BACKEND)) {
      return fs.readFileSync(PUBLIC_KEY_BACKEND, 'utf8');
    }
    if (fs.existsSync(PUBLIC_KEY_ROOT)) {
      return fs.readFileSync(PUBLIC_KEY_ROOT, 'utf8');
    }
    if (fs.existsSync(KEYSTORE_FILE)) {
      const rawData = fs.readFileSync(KEYSTORE_FILE, 'utf8');
      return JSON.parse(rawData).publicKey;
    }
    throw new Error('Clave pública de lanzamiento no encontrada.');
  }

  /**
   * Firma un payload con RSA-PSS SHA-256
   */
  static sign(data, passphrase = null) {
    const { privateKey, metadata } = this.loadPrivateKey(passphrase);
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(typeof data === 'string' ? Buffer.from(data, 'utf8') : data);

    const signature = signer.sign({
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST
    }, 'base64');

    return {
      signature,
      fingerprint: metadata.fingerprint,
      author: metadata.author,
      algorithm: 'RSA-PSS-SHA256'
    };
  }

  /**
   * Verifica la firma de datos contra la clave pública
   */
  static verify(data, signatureBase64, publicKeyPem = null) {
    const pubKey = publicKeyPem || this.loadPublicKey();
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(typeof data === 'string' ? Buffer.from(data, 'utf8') : data);

    return verifier.verify({
      key: pubKey,
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST
    }, Buffer.from(signatureBase64, 'base64'));
  }
}

// CLI handler
if (require.main === module) {
  const args = process.argv.slice(2);
  const action = args[0] || '--info';

  try {
    if (action === '--init' || action === '--force') {
      const force = action === '--force' || args.includes('--force');
      const res = KeystoreManager.initKeystore({ force });
      console.log('\x1b[32m[✓] Almacén de Claves de Lanzamiento CREADO CON ÉXITO\x1b[0m');
      console.log(`    📁 Archivo Keystore: ${res.keystorePath}`);
      console.log(`    🔑 Clave Pública:    ${res.publicKeyPath}`);
      console.log(`    🆔 Huella (SHA-256): ${res.fingerprint}`);
      console.log(`    👤 Autor Oficial:    ${res.author}`);
    } else if (action === '--info') {
      if (!fs.existsSync(KEYSTORE_FILE)) {
        console.log('\x1b[33m[-] No se ha inicializado el Keystore aún. Ejecute: npm run keystore:init\x1b[0m');
      } else {
        const raw = JSON.parse(fs.readFileSync(KEYSTORE_FILE, 'utf8'));
        console.log('\x1b[36m=== INFORMACIÓN DEL KEYSTORE DE LANZAMIENTO ===\x1b[0m');
        console.log(`  👤 Autor:        ${raw.metadata.author}`);
        console.log(`  🏛️ Organización: ${raw.metadata.organization}`);
        console.log(`  🔒 Tipo Clave:   ${raw.metadata.keyType}`);
        console.log(`  🆔 Huella SHA256: ${raw.metadata.fingerprint}`);
        console.log(`  📅 Creación:     ${raw.metadata.createdAt}`);
      }
    }
  } catch (err) {
    console.error(`\x1b[31m[ERROR] ${err.message}\x1b[0m`);
    process.exit(1);
  }
}

module.exports = {
  KeystoreManager,
  ROOT_DIR,
  KEYSTORE_DIR,
  KEYSTORE_FILE,
  PUBLIC_KEY_ROOT,
  PUBLIC_KEY_BACKEND,
  DEFAULT_AUTHOR,
  DEFAULT_ORG,
  calculateFingerprint
};
