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
//   tareas             → lo que se puede hacer en él: alimenta el buscador (texto, ruta interna y palabras para hallarlo)
//   botonArriba        → pone el botón "Portal" arriba (por defecto va abajo a la izquierda)
// Las expresiones se comparan con la ruta interna en minúsculas (sin el prefijo del sistema).

// Contacto de ventas de la página /vitrina. Si se deja vacío, esa página solo ofrece copiar el mensaje.
//   whatsapp: con código de país y sin espacios ni signos, por ejemplo 51999999999
export const CONTACTO = { whatsapp: '', correo: '' };

export const SISTEMAS = [
  {
    id: 'talleres',
    nombre: 'Talleres',
    descripcion: 'Inscripción a talleres municipales y pago en línea.',
    accion: 'Ver talleres',
    tareas: [
      { texto: 'Inscribir a un menor', ruta: 'menor.html', claves: 'taller hijo hija niño curso deporte danza futbol voley' },
      { texto: 'Inscribir a un adulto', ruta: 'adulto.html', claves: 'taller inscribirme curso deporte danza' },
      { texto: 'Ver todos los talleres', ruta: '', claves: 'inscripcion horario sede edad' }
    ],
    entrada: 'backend/server.js',
    rutasPrivadas: [/^\/admin(\.html|\.js)?(\/|$)/, /^\/api\/talleres\/admin(\/|$)/, /^\/api\/legal\/audit(\/|$)/]
  },
  {
    id: 'canchas',
    nombre: 'Canchas',
    descripcion: 'Reserva de canchas y lozas deportivas por día y hora.',
    accion: 'Reservar cancha',
    tareas: [{ texto: 'Reservar una cancha', ruta: '', claves: 'loza losa grass futbol voley basquet horario alquilar' }],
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
    tareas: [
      { texto: 'Consultar un ticket', ruta: '', claves: 'estado seguimiento solicitud reclamo' },
      { texto: 'Pedir un servicio de limpieza', ruta: '', claves: 'basura desmonte reciclaje poda jardin' },
      { texto: 'Consultar sobre rentas', ruta: '', claves: 'predial arbitrios deuda impuesto pago' },
      { texto: 'Trámites de registro civil', ruta: '', claves: 'matrimonio divorcio boda edictos' }
    ],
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
    tareas: [
      { texto: 'Atender solicitudes pendientes', ruta: '', claves: 'bandeja tickets vecinos' },
      { texto: 'Ver el mapa de solicitudes', ruta: '', claves: 'sig territorial zonas' }
    ],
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
    tareas: [
      { texto: 'Ver presupuesto y gastos', ruta: '', claves: 'ejecucion dinero' },
      { texto: 'Buscar personal o locadores', ruta: '', claves: 'trabajador dni planilla' },
      { texto: 'Buscar un proveedor', ruta: '', claves: 'ruc empresa' }
    ],
    entrada: 'backend/server.js',
    privado: true,
    loginPropio: /^\/login(\.html)?$/,
    marcaSesion: 'isLoggedIn'
  }
];
