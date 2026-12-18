const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');
const { KeystoreManager, ROOT_DIR, DEFAULT_AUTHOR, DEFAULT_ORG } = require('./KeystoreManager');

const OUTPUT_MANIFEST_ROOT = path.join(ROOT_DIR, 'release.manifest.signed.json');
const OUTPUT_MANIFEST_BACKEND = path.join(ROOT_DIR, 'backend/src/infrastructure/config/release.manifest.signed.json');
const OUTPUT_MANIFEST_BACKEND_ALT = path.join(ROOT_DIR, 'backend/config/release.manifest.signed.json');

/**
 * Obtiene el hash del último commit de Git de forma segura
 */
function getGitCommit() {
  try {
    return execSync('git rev-parse HEAD', { cwd: ROOT_DIR, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'NO_GIT_REPO';
  }
}

/**
 * Escanea recursivamente un directorio excluyendo archivos ignorados o temporales
 */
function scanDirectory(dirPath, relativeBase = ROOT_DIR, fileList = []) {
  if (!fs.existsSync(dirPath)) return fileList;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const relPath = path.relative(relativeBase, fullPath).replace(/\\/g, '/');

    // Reglas de exclusión de archivos temporales, secretos o artefactos volátiles
    if (
      entry.name.startsWith('.') ||
      entry.name === 'node_modules' ||
      entry.name.endsWith('.log') ||
      entry.name.endsWith('.tmp') ||
      entry.name.includes('.keystore') ||
      entry.name.includes('.env') ||
      entry.name.includes('release.manifest.signed.json') ||
      entry.name.endsWith('.bak')
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      scanDirectory(fullPath, relativeBase, fileList);
    } else if (entry.isFile()) {
      fileList.push({ fullPath, relPath });
    }
  }
  return fileList;
}

/**
 * Calcula el hash SHA-256 de un archivo
 */
function calculateFileSha256(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
  return {
    sha256: hash,
    size: fileBuffer.length
  };
}

/**
 * Genera y firma criptográficamente el manifiesto de lanzamiento
 */
function signRelease({ passphrase = null } = {}) {
  // Asegurarse de que el Keystore exista, si no crearlo automáticamente
  try {
    KeystoreManager.loadPublicKey();
  } catch {
    console.log('\x1b[33m[*] Inicializando Keystore automáticamente antes de la firma...\x1b[0m');
    KeystoreManager.initKeystore({ passphrase });
  }

  const rawFiles = [];

  // 1. Backend Core & Directories
  const backendDirs = [
    'backend/src',
    'backend/controllers',
    'backend/services',
    'backend/routes',
    'backend/config',
    'backend/domain',
    'backend/infrastructure',
    'backend/middlewares',
    'backend/migrations'
  ];
  for (const bDir of backendDirs) {
    const full = path.join(ROOT_DIR, bDir);
    if (fs.existsSync(full)) {
      scanDirectory(full, ROOT_DIR, rawFiles);
    }
  }

  const singleBackendFiles = [
    path.join(ROOT_DIR, 'backend/package.json'),
    path.join(ROOT_DIR, 'backend/app.js'),
    path.join(ROOT_DIR, 'backend/server.js')
  ];
  for (const f of singleBackendFiles) {
    if (fs.existsSync(f)) {
      rawFiles.push({ fullPath: f, relPath: path.relative(ROOT_DIR, f).replace(/\\/g, '/') });
    }
  }

  // 2. Frontend Assets & Code
  const frontendDist = path.join(ROOT_DIR, 'frontend/dist');
  if (fs.existsSync(frontendDist)) {
    scanDirectory(frontendDist, ROOT_DIR, rawFiles);
  }
  const frontendDirs = [
    'frontend/src',
    'frontend/css',
    'frontend/js'
  ];
  for (const fDir of frontendDirs) {
    const full = path.join(ROOT_DIR, fDir);
    if (fs.existsSync(full)) {
      scanDirectory(full, ROOT_DIR, rawFiles);
    }
  }

  const singleFrontendFiles = [
    'frontend/package.json',
    'frontend/index.html',
    'frontend/login.html',
    'frontend/builder.html',
    'frontend/profile.html',
    'frontend/settings.html'
  ];
  for (const ff of singleFrontendFiles) {
    const full = path.join(ROOT_DIR, ff);
    if (fs.existsSync(full)) {
      rawFiles.push({ fullPath: full, relPath: ff });
    }
  }

  // 3. Raíz del Proyecto
  const rootFiles = ['package.json', 'README.md', 'arrancar_servidor.bat'];
  for (const rf of rootFiles) {
    const full = path.join(ROOT_DIR, rf);
    if (fs.existsSync(full)) {
      rawFiles.push({ fullPath: full, relPath: rf });
    }
  }

  // Deduplicación estricta
  const seen = new Set();
  const filesToInclude = [];
  for (const item of rawFiles) {
    if (!seen.has(item.relPath)) {
      seen.add(item.relPath);
      filesToInclude.push(item);
    }
  }

  // 4. Calcular hashes de cada archivo
  const fileManifest = {};
  let totalBytes = 0;

  // Orden alfabético estricto para determinismo
  filesToInclude.sort((a, b) => a.relPath.localeCompare(b.relPath));

  for (const item of filesToInclude) {
    const meta = calculateFileSha256(item.fullPath);
    fileManifest[item.relPath] = meta;
    totalBytes += meta.size;
  }

  const pkgRoot = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  const now = new Date();
  const releaseId = `REL-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;

  // 5. Payload canónico del manifiesto
  const manifestPayload = {
    manifestVersion: '1.0.0',
    application: pkgRoot.name || 'dashboard',
    version: pkgRoot.version || '1.0.0',
    releaseId,
    timestamp: now.toISOString(),
    author: DEFAULT_AUTHOR,
    organization: DEFAULT_ORG,
    gitCommit: getGitCommit(),
    summary: {
      totalFiles: Object.keys(fileManifest).length,
      totalBytes
    },
    files: fileManifest
  };

  // Convertir a string JSON canónico determinista (claves ordenadas)
  const canonicalPayloadString = JSON.stringify(manifestPayload, Object.keys(manifestPayload).sort(), 2);

  // 6. Firma Criptográfica Asimétrica (RSA-4096-PSS SHA-256)
  const signResult = KeystoreManager.sign(canonicalPayloadString, passphrase);

  // 7. Envoltorio firmado final
  const signedReleaseEnvelope = {
    payload: manifestPayload,
    signature: {
      algorithm: signResult.algorithm,
      fingerprint: signResult.fingerprint,
      signedBy: signResult.author,
      signedAt: now.toISOString(),
      value: signResult.signature
    }
  };

  const outputContent = JSON.stringify(signedReleaseEnvelope, null, 2);

  // Guardar en la raíz y en backend configs
  fs.writeFileSync(OUTPUT_MANIFEST_ROOT, outputContent, 'utf8');

  const bDirs = [path.dirname(OUTPUT_MANIFEST_BACKEND), path.dirname(OUTPUT_MANIFEST_BACKEND_ALT)];
  for (const dir of bDirs) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(OUTPUT_MANIFEST_BACKEND, outputContent, 'utf8');
  fs.writeFileSync(OUTPUT_MANIFEST_BACKEND_ALT, outputContent, 'utf8');

  return {
    releaseId,
    signedManifestPath: OUTPUT_MANIFEST_ROOT,
    fingerprint: signResult.fingerprint,
    totalFiles: manifestPayload.summary.totalFiles,
    totalBytes: manifestPayload.summary.totalBytes,
    author: signResult.author,
    timestamp: now.toISOString()
  };
}

// Ejecución directa por CLI
if (require.main === module) {
  try {
    console.log('\x1b[36m=== INICIANDO FIRMA CRIPTOGRÁFICA DE LANZAMIENTO ===\x1b[0m');
    const result = signRelease();
    console.log(`\x1b[32m[✓] MANIFIESTO DE LANZAMIENTO FIRMADO CON ÉXITO\x1b[0m`);
    console.log(`    🆔 ID de Release:     ${result.releaseId}`);
    console.log(`    👤 Firmado Por:       ${result.author}`);
    console.log(`    🔑 Huella Clave:      ${result.fingerprint}`);
    console.log(`    📦 Archivos Sellados: ${result.totalFiles} archivos (${(result.totalBytes / 1024 / 1024).toFixed(2)} MB)`);
    console.log(`    📝 Archivo Generado:  ${result.signedManifestPath}`);
  } catch (err) {
    console.error(`\x1b[31m[ERROR EN FIRMA] ${err.message}\x1b[0m`);
    process.exit(1);
  }
}

module.exports = {
  signRelease,
  OUTPUT_MANIFEST_ROOT,
  OUTPUT_MANIFEST_BACKEND,
  OUTPUT_MANIFEST_BACKEND_ALT,
  calculateFileSha256
};
