// Catálogo de sistemas. Para añadir otro: copiarlo en apps/ y agregar aquí su entrada.
//   privado: true      → todo el sistema exige iniciar sesión en el portal
//   rutasPrivadas      → el sistema es público, pero estas rutas exigen iniciar sesión
//   rutasBloqueadas    → nunca se sirven
//   loginPropio        → su pantalla de login no se usa: la clave del portal es la única. Llegar a ella (al salir
//                        o por inactividad) cierra la sesión del portal
//   panel              → página interna de un sistema público: su login propio lleva a ella con la clave del portal,
//                        y solo cierra la sesión si se llega desde el panel (botón de salir)
//   marcaSesion        → dato que el sistema busca en el navegador para saber que ya se inició sesión
//   clicInicial        → elemento que se pulsa al entrar, si existe en la página
//   botonArriba        → pone el botón "Portal" arriba (por defecto va abajo a la izquierda)
// Las expresiones se comparan con la ruta interna en minúsculas (sin el prefijo del sistema).
export const SISTEMAS = [
  {
    id: 'talleres',
    nombre: 'Talleres',
    descripcion: 'Inscripción a talleres municipales y pago en línea.',
    accion: 'Ver talleres',
    entrada: 'backend/server.js',
    rutasPrivadas: [/^\/admin(\.html|\.js)?(\/|$)/, /^\/api\/talleres\/admin(\/|$)/, /^\/api\/legal\/audit(\/|$)/]
  },
  {
    id: 'canchas',
    nombre: 'Canchas',
    descripcion: 'Reserva de canchas y lozas deportivas por día y hora.',
    accion: 'Reservar cancha',
    entrada: 'backend/server.js',
    rutasPrivadas: [/^\/(admin|login)\.(html|js)$/, /^\/src\/(admin|login)\.js$/],
    loginPropio: /^\/login(\.html)?$/,
    panel: '/admin.html',
    marcaSesion: 'mcdl_admin_session'
  },
  {
    id: 'chatbot',
    nombre: 'Asistente virtual',
    descripcion: 'Consultas, solicitudes y seguimiento de tickets por chat.',
    accion: 'Abrir asistente',
    entrada: 'server.js',
    botonArriba: true,
    clicInicial: 'body:has(#chat-widget.chat-hidden) #chat-button',
    rutasBloqueadas: [/^\/(server\.js|package(-lock)?\.json)$/, /\.md$/]
  },
  {
    id: 'dashboard-chat',
    nombre: 'Centro de comando',
    descripcion: 'Solicitudes, encuestas y mapa de lo que llega por el asistente.',
    accion: 'Abrir',
    entrada: 'backend/src/server.js',
    privado: true,
    loginPropio: /^\/login(\.html)?$/,
    marcaSesion: 'isLoggedIn'
  },
  {
    id: 'dashboard',
    nombre: 'Control presupuestal',
    descripcion: 'Presupuesto, logística, tesorería y personal.',
    accion: 'Abrir',
    entrada: 'backend/server.js',
    privado: true,
    loginPropio: /^\/login(\.html)?$/,
    marcaSesion: 'isLoggedIn'
  }
];
