const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { KeystoreManager, ROOT_DIR } = require('./KeystoreManager');
const { OUTPUT_MANIFEST_ROOT, OUTPUT_MANIFEST_BACKEND, calculateFileSha256 } = require('./signRelease');

/**
 * Verifica la autenticidad y la integridad de un release firmado
 */
function verifyRelease({ manifestPath = null, publicKeyPem = null } = {}) {
  // 1. Localizar manifiesto firmado
  let targetManifest = manifestPath;
  if (!targetManifest) {
    if (fs.existsSync(OUTPUT_MANIFEST_ROOT)) {
      targetManifest = OUTPUT_MANIFEST_ROOT;
    } else if (fs.existsSync(OUTPUT_MANIFEST_BACKEND)) {
      targetManifest = OUTPUT_MANIFEST_BACKEND;
    } else if (fs.existsSync(path.join(ROOT_DIR, 'backend/config/release.manifest.signed.json'))) {
      targetManifest = path.join(ROOT_DIR, 'backend/config/release.manifest.signed.json');
    }
  }

  if (!targetManifest || !fs.existsSync(targetManifest)) {
    return {
      success: false,
      error: 'No se encontró ningún manifiesto firmado (release.manifest.signed.json). Ejecute primero npm run release:sign.'
    };
  }

  // 2. Cargar manifiesto y clave pública
  const manifestData = JSON.parse(fs.readFileSync(targetManifest, 'utf8'));
  const { payload, signature } = manifestData;

  const pubKey = publicKeyPem || KeystoreManager.loadPublicKey();

  // 3. Reconstruir payload canónico determinista para verificar firma
  const canonicalPayloadString = JSON.stringify(payload, Object.keys(payload).sort(), 2);

  // 4. Verificación Criptográfica de la Firma Digital (Autenticidad & No Repudio)
  const isSignatureValid = KeystoreManager.verify(canonicalPayloadString, signature.value, pubKey);

  if (!isSignatureValid) {
    return {
      success: false,
      tampered: true,
      error: 'CRÍTICO: La firma criptográfica de lanzamiento NO ES VÁLIDA. El archivo de manifiesto fue adulterado o firmado por una entidad no autorizada.',
      details: {
        claimedAuthor: signature.signedBy,
        keyFingerprint: signature.fingerprint
      }
    };
  }

  // 5. Verificación de Integridad de Archivos (Anti-Tampering a nivel de byte)
  const tamperedFiles = [];
  const missingFiles = [];
  let checkedCount = 0;

  for (const [relPath, meta] of Object.entries(payload.files)) {
    const fullPath = path.join(ROOT_DIR, relPath);
    if (!fs.existsSync(fullPath)) {
      missingFiles.push(relPath);
      continue;
    }

    const diskMeta = calculateFileSha256(fullPath);
    if (diskMeta.sha256 !== meta.sha256) {
      tamperedFiles.push({
        file: relPath,
        expectedSha256: meta.sha256,
        actualSha256: diskMeta.sha256
      });
    } else {
      checkedCount++;
    }
  }

  const hasAnomalies = tamperedFiles.length > 0 || missingFiles.length > 0;

  return {
    success: !hasAnomalies,
    tampered: hasAnomalies,
    signatureVerified: true,
    releaseId: payload.releaseId,
    author: payload.author,
    organization: payload.organization,
    gitCommit: payload.gitCommit,
    keyFingerprint: signature.fingerprint,
    totalFilesExpected: payload.summary.totalFiles,
    filesCheckedOk: checkedCount,
    tamperedFiles,
    missingFiles,
    timestamp: payload.timestamp
  };
}

// Ejecución directa por CLI
if (require.main === module) {
  try {
    console.log('\x1b[36m=== AUDITORÍA CRIPTOGRÁFICA DE LANZAMIENTO ===\x1b[0m');
    const result = verifyRelease();

    if (!result.success) {
      console.error(`\x1b[31m[ALERTA DE INTEGRIDAD] FALLO DE VERIFICACIÓN:\x1b[0m`);
      console.error(`  ${result.error || 'Se detectaron modificaciones no autorizadas en el código fuente.'}`);
      if (result.tamperedFiles && result.tamperedFiles.length > 0) {
        console.error('\x1b[31m  Archivos adulterados:\x1b[0m');
        result.tamperedFiles.forEach(t => console.error(`    - ${t.file}`));
      }
      if (result.missingFiles && result.missingFiles.length > 0) {
        console.error('\x1b[31m  Archivos eliminados o faltantes:\x1b[0m');
        result.missingFiles.forEach(m => console.error(`    - ${m}`));
      }
      process.exit(1);
    } else {
      console.log(`\x1b[32m[✓] FIRMA Y CÓDIGO 100% ÍNTEGROS Y AUTÉNTICOS\x1b[0m`);
      console.log(`    🆔 ID de Release:     ${result.releaseId}`);
      console.log(`    👤 Autor Legítimo:    ${result.author}`);
      console.log(`    🏛️ Organización:      ${result.organization}`);
      console.log(`    🔒 Algoritmo:         RSA-4096-PSS SHA-256`);
      console.log(`    🔑 Huella Digital:    ${result.keyFingerprint}`);
      console.log(`    🌿 Git Commit:        ${result.gitCommit}`);
      console.log(`    🛡️ Archivos Validados:${result.filesCheckedOk} / ${result.totalFilesExpected} intactos (0 alteraciones)`);
      console.log(`    📅 Fecha de Firma:    ${result.timestamp}`);
      process.exit(0);
    }
  } catch (err) {
    console.error(`\x1b[31m[ERROR] ${err.message}\x1b[0m`);
    process.exit(1);
  }
}

module.exports = {
  verifyRelease
};
