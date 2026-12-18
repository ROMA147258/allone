// Formulario de acceso al portal.
const $ = (id) => document.getElementById(id);

function destino() {
  const pedido = new URLSearchParams(location.search).get('volver') || '/';
  try {
    const url = new URL(pedido, location.origin);
    return url.origin === location.origin ? url.pathname + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}

// Una sesión nueva no debe heredar la que cada sistema guardó en el navegador (podría estar vencida).
function olvidarSesionesAnteriores() {
  for (const almacen of [localStorage, sessionStorage]) {
    for (const clave of Object.keys(almacen)) {
      if (/^dashboard(-chat)?:(isLoggedIn|auth_token)$/.test(clave)) almacen.removeItem(clave);
    }
  }
}

$('mostrar').addEventListener('click', () => {
  const visible = $('clave').type === 'text';
  $('clave').type = visible ? 'password' : 'text';
  $('mostrar').textContent = visible ? 'Mostrar' : 'Ocultar';
  $('mostrar').setAttribute('aria-pressed', String(!visible));
});

$('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const boton = $('enviar');
  if (boton.disabled) return;
  boton.disabled = true;
  $('error').textContent = '';
  try {
    const r = await fetch('/portal/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: $('usuario').value, clave: $('clave').value })
    });
    if (r.ok) {
      try { olvidarSesionesAnteriores(); } catch { /* almacenamiento bloqueado */ }
      return location.replace(destino());
    }
    $('error').textContent = (await r.json()).error;
    $('clave').select();
  } catch {
    $('error').textContent = 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.';
  }
  boton.disabled = false;
  return undefined;
});
