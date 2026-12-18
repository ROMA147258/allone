/**
 * GOBERNA - Automated Verification Suite
 * Tests brand fidelity, responsive metrics, zero tech-exposure, and static assets.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

let totalTests = 0;
let passedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}:`, err.message);
  }
}

console.log('\n============================================================');
console.log(' 🛡️  EJECUTANDO SUITE DE PRUEBAS - SISTEMA GOBERNA SGTI');
console.log('============================================================\n');

test('1. Existencia de favicon.svg oficial de Goberna en ubicaciones clave', () => {
  const rootFavicon = path.join(ROOT_DIR, 'favicon.svg');
  const feFavicon = path.join(FRONTEND_DIR, 'favicon.svg');
  const imgFavicon = path.join(FRONTEND_DIR, 'img', 'favicon.svg');

  assert.ok(fs.existsSync(rootFavicon), 'favicon.svg debe existir en raíz');
  assert.ok(fs.existsSync(feFavicon), 'favicon.svg debe existir en frontend/');
  assert.ok(fs.existsSync(imgFavicon), 'favicon.svg debe existir en frontend/img/');

  const content = fs.readFileSync(feFavicon, 'utf8');
  assert.ok(content.includes('227.08 202.20 94 94'), 'Debe contener viewBox oficial de Goberna');
});

test('2. Existencia de emblemas e isotipos vectoriales GOBERNA', () => {
  const isotipo = path.join(FRONTEND_DIR, 'img', 'goberna-isotipo.svg');
  const isotipoCirc = path.join(FRONTEND_DIR, 'img', 'goberna-isotipo-circular.svg');
  const flotandoGif = path.join(FRONTEND_DIR, 'img', 'goberna-isotipo-flotando.gif');

  assert.ok(fs.existsSync(isotipo), 'goberna-isotipo.svg debe existir');
  assert.ok(fs.existsSync(isotipoCirc), 'goberna-isotipo-circular.svg debe existir');
  assert.ok(fs.existsSync(flotandoGif), 'goberna-isotipo-flotando.gif debe existir');
});

test('3. Verificación de Favicon Dinámico en main.js (Goberna Ambar + Navy)', () => {
  const mainJsPath = path.join(FRONTEND_DIR, 'js', 'main.js');
  const mainJs = fs.readFileSync(mainJsPath, 'utf8');

  assert.ok(mainJs.includes('Favicon Dinámico GOBERNA'), 'main.js debe tener la función actualizada de Goberna');
  assert.ok(mainJs.includes('#04213c'), 'Debe usar fondo azul profundo Goberna');
  assert.ok(mainJs.includes('#f5af31'), 'Debe usar trazo y emblema ámbar Goberna');
  assert.ok(!mainJs.includes('Hoja Ecológica GDA'), 'No debe contener la antigua hoja ecológica');
});

test('4. Verificación de Grilla de Indicadores sin Espacio Vacío (styles.css)', () => {
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.ok(css.includes('grid-template-columns: repeat(5, minmax(0, 1fr))'), 'kpi-grid debe tener 5 columnas simétricas');
  assert.ok(css.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'), 'eco-impact-banner debe tener 3 columnas simétricas');
  assert.ok(css.includes('.kpi-grid .kpi-card:last-child'), 'El último indicador debe expandirse en móviles para eliminar huecos');
});

test('5. Ocultación del botón de panel izquierdo en celulares (styles.css)', () => {
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.ok(css.includes('#sidebar-toggle') && css.includes('display: none !important'), 'El botón del panel izquierdo debe estar oculto en móvil');
});

test('6. Verificación de Tokens de Marca GOBERNA en styles.css', () => {
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.ok(css.includes('--azul-profundo: #04213c'), 'Token --azul-profundo debe ser #04213c');
  assert.ok(css.includes('--ambar: #f5af31'), 'Token --ambar debe ser #f5af31');
  assert.ok(css.includes('Barlow Condensed'), 'Tipografía Barlow Condensed debe estar configurada');
  assert.ok(css.includes('IBM Plex Sans'), 'Tipografía IBM Plex Sans debe estar configurada');
});

test('7. Verificación de nombres y títulos institucionales en index.html', () => {
  const htmlPath = path.join(FRONTEND_DIR, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.ok(html.includes('Centro de Inteligencia y Comando GOBERNA'), 'Título del centro de comando actualizado');
  assert.ok(html.includes('Administrador Goberna'), 'Perfil administrativo actualizado a Goberna');
  assert.ok(html.includes('Tendencias y Analíticas Operativas GOBERNA'), 'Módulo de analíticas actualizado a Goberna');
  assert.ok(html.includes('img/favicon.svg'), 'Referencia al favicon oficial de Goberna');
});

test('8. Verificación de pantalla de Login Institucional Goberna', () => {
  const loginPath = path.join(FRONTEND_DIR, 'login.html');
  const login = fs.readFileSync(loginPath, 'utf8');

  assert.ok(login.includes('GOBERNA'), 'Login debe mostrar marca GOBERNA');
  assert.ok(login.includes('goberna-isotipo-flotando.gif'), 'Login debe incluir isotipo flotante');
  assert.ok(login.includes('#04213c'), 'Login debe usar paleta azul profundo');
});

test('9. Verificación de Tooltips estilizados Goberna en sidebar colapsado', () => {
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  const uiPath = path.join(FRONTEND_DIR, 'js', 'ui.js');
  const ui = fs.readFileSync(uiPath, 'utf8');

  assert.ok(css.includes('.sidebar-floating-tooltip'), 'styles.css debe incluir .sidebar-floating-tooltip');
  assert.ok(css.includes('tooltipGobernaIn'), 'styles.css debe tener animación para tooltips');
  assert.ok(ui.includes('sidebar-floating-tooltip'), 'ui.js debe registrar eventos de tooltips flotantes');
});

test('10. Expansión funcional del sidebar al 50% de ventana (Splitscreen)', () => {
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  const uiPath = path.join(FRONTEND_DIR, 'js', 'ui.js');
  const ui = fs.readFileSync(uiPath, 'utf8');

  assert.ok(css.includes('body:not(.sidebar-collapsed) .sidebar') && css.includes('width: var(--sidebar-width) !important'), 'Permite expandir sidebar en viewport mediano');
  assert.ok(ui.includes('sidebar-open') && ui.includes('sidebar-collapsed'), 'ui.js sincroniza clases de colapso y apertura');
});

test('11. Botón visible para colapsar/ocultar el panel dentro de la cabecera del sidebar', () => {
  const htmlPath = path.join(FRONTEND_DIR, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const cssPath = path.join(FRONTEND_DIR, 'css', 'styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  const uiPath = path.join(FRONTEND_DIR, 'js', 'ui.js');
  const ui = fs.readFileSync(uiPath, 'utf8');

  assert.ok(html.includes('id="sidebar-close-btn"'), 'index.html debe contener el botón sidebar-close-btn');
  assert.ok(css.includes('.sidebar-inner-toggle'), 'styles.css debe estilizar .sidebar-inner-toggle');
  assert.ok(ui.includes('sidebarCloseBtn'), 'ui.js debe registrar el evento de cierre');
});

console.log('\n------------------------------------------------------------');
console.log(` RESULTADOS: ${passedTests}/${totalTests} pruebas exitosas.`);
console.log('------------------------------------------------------------\n');

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
