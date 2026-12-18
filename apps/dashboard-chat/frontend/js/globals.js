// --- VARIABLES GLOBALES - GERENCIA DE DESARROLLO AMBIENTAL (GDA - EcoMCLR) ---
window.API_URL = '/api/solicitudes';
window.SYNC_SHEETS_URL = '/api/sync-sheets';

// URL por defecto de sincronización (Google Apps Script Web App de Carmen de la Legua)
window.DEFAULT_APPS_SCRIPT_URL = "https://script.google.com/macros/s/PON_EL_ID_DE_TU_SCRIPT/exec";
window.DEFAULT_SHEET_ID = "1FDCFtmenNmhgeLyNngnD2kCUh1UcQh0OibnpPhaWpsg";
let savedGoogleUrl = localStorage.getItem('googleSheetsUrl');
if (savedGoogleUrl && !savedGoogleUrl.includes("PON_EL_ID_DE_TU_SCRIPT")) {
    savedGoogleUrl = window.DEFAULT_APPS_SCRIPT_URL;
    localStorage.setItem('googleSheetsUrl', savedGoogleUrl);
}
window.GOOGLE_APP_SCRIPT_URL = savedGoogleUrl || window.DEFAULT_APPS_SCRIPT_URL;

// Datos globales en memoria
window.dataGlobalSolicitudes = [];
window.filtroSubgerenciaActiva = 'TODAS'; // 'TODAS', 'LIMPIEZA', 'AREAS_VERDES', 'GESTION_AMBIENTAL'
window.solicitudSeleccionada = null;

// Extraer ID de archivo de Google Drive
window.obtenerFileIdDrive = function(url) {
    if (!url || typeof url !== 'string') return null;
    const matchD = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (matchD && matchD[1]) return matchD[1];
    const matchId = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (matchId && matchId[1]) return matchId[1];
    return null;
};

// Catálogo Oficial de Evidencias Fotográficas Municipales (GDA Carmen de la Legua)
window.MUNICIPAL_EVIDENCE_PHOTOS = [
    {
        url: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80',
        sub: 'LIMPIEZA',
        desc: 'Recolección y barrido de residuos en vía pública',
        keywords: ['basura', 'limpieza', 'residuos', 'barrido', 'atención ciudadana general', 'p']
    },
    {
        url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
        sub: 'AREAS_VERDES',
        desc: 'Mantenimiento y poda correctiva de arbolado urbano',
        keywords: ['árbol', 'poda', 'ramas', 'parque', 'ornato', 'desbroce']
    },
    {
        url: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80',
        sub: 'AREAS_VERDES',
        desc: 'Corte de grass y perfilado en áreas recreativas',
        keywords: ['grass', 'césped', 'jardín', 'verde', 'riego', 'corte de grass']
    },
    {
        url: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80',
        sub: 'GESTION_AMBIENTAL',
        desc: 'Programa Recicla Carmen: empadronamiento y segregación',
        keywords: ['recicla', 'reciclaje', 'segregación', 'plástico', 'botellas']
    },
    {
        url: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?w=800&auto=format&fit=crop&q=80',
        sub: 'GESTION_AMBIENTAL',
        desc: 'Cosecha de compost orgánico en Ecoparque Yachay Mayu',
        keywords: ['compost', 'ecoparque', 'yachay mayu', 'abono', 'orgánico', 'tierra']
    },
    {
        url: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800&auto=format&fit=crop&q=80',
        sub: 'LIMPIEZA',
        desc: 'Erradicación de desmonte y escombros menores',
        keywords: ['desmonte', 'escombros', 'construcción', 'obra', 'bloques']
    },
    {
        url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=800&auto=format&fit=crop&q=80',
        sub: 'GESTION_AMBIENTAL',
        desc: 'Inspección de fiscalización y control ambiental vecinal',
        keywords: ['denuncia', 'fiscalización', 'humo', 'arrojo', 'ruido', 'infracción']
    },
    {
        url: 'https://images.unsplash.com/photo-1611288875664-77bfd0fe3d2f?w=800&auto=format&fit=crop&q=80',
        sub: 'LIMPIEZA',
        desc: 'Campaña Techo Limpio: acopio de trastos y enseres',
        keywords: ['techo limpio', 'trastos', 'muebles', 'madera', 'enseres']
    }
];

// Estado global para enriquecimiento de fotos en la interfaz
window.modoFotosDemostracion = localStorage.getItem('gda_modo_fotos_demo') !== 'false';

// Formateador universal de imágenes de evidencia (Proxy local, Google Drive, Base64, URLs directas y Catálogo Municipal)
window.formatearUrlFoto = function(foto, tipoServicio = '', id = 0, subgerencia = '') {
    if (typeof foto === 'string') {
        const f = foto.trim();
        
        // 1. Si es Base64 directa
        if (f.startsWith('data:image/')) {
            return f;
        }
        
        // 2. Si es un enlace de Google Drive o googleusercontent
        if (f.includes('drive.google.com') || f.includes('googleusercontent.com') || f.includes('/api/foto-proxy')) {
            const fileId = window.obtenerFileIdDrive(f);
            if (fileId) {
                return `/api/foto-proxy?id=${fileId}`;
            }
        }
        
        // 3. Si es una URL http/https estándar válida que no sea 'sin foto'
        if ((f.startsWith('http://') || f.startsWith('https://') || f.startsWith('/')) && !f.toLowerCase().includes('sin foto')) {
            return f;
        }
    }
    
    // 4. Si no tiene foto cargada y el modo de evidencias contextuales está activo
    if (window.modoFotosDemostracion) {
        const txt = `${tipoServicio} ${subgerencia}`.toLowerCase();
        // Buscar coincidencia en catálogo municipal
        const encontrada = window.MUNICIPAL_EVIDENCE_PHOTOS.find(p => {
            return p.keywords.some(kw => txt.includes(kw));
        });
        if (encontrada) {
            return encontrada.url;
        }
        // Fallback determinístico por ID numérico
        const idx = Math.abs(Number(id) || 1) % window.MUNICIPAL_EVIDENCE_PHOTOS.length;
        return window.MUNICIPAL_EVIDENCE_PHOTOS[idx].url;
    }
    
    return null;
};

// Obtener enlace original o descargable
window.obtenerUrlOriginalFoto = function(foto, tipoServicio = '', id = 0) {
    if (typeof foto === 'string') {
        const f = foto.trim();
        if (f && !f.toLowerCase().includes('sin foto')) {
            const fileId = window.obtenerFileIdDrive(f);
            if (fileId) {
                return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
            }
            if (f.startsWith('http://') || f.startsWith('https://')) return f;
            if (f.startsWith('data:image/')) return f;
        }
    }
    if (window.modoFotosDemostracion) {
        return window.formatearUrlFoto(foto, tipoServicio, id);
    }
    return null;
};

// Referencias de Mapas Leaflet
window.mapaLeaflet = null;
window.incidentsLayerGroup = null;
window.landmarksLayerGroup = null;
window.sectorsLayerGroup = null;

// Referencias de Gráficos Chart.js
window.chartServicios = null;
window.chartEstados = null;
window.chartTendencia = null;
window.chartSubgerencias = null;
window.chartBalanceEco = null;

// Catálogo Oficial de las 3 Subgerencias de la GDA
window.CATALOGO_SUBGERENCIAS = {
    LIMPIEZA: {
        nombre: 'Limpieza Pública y Residuos',
        icono: 'fa-broom',
        color: '#38bdf8',
        colorLight: 'rgba(56, 189, 248, 0.15)',
        servicios: [
            'Acumulación de Basura',
            'Recojo de Desmonte',
            'Recojo de Desmontes',
            'Baldeo y Desinfección',
            'Baldeo, limpieza y desinfección',
            'Techo Limpio y Trastos',
            'Limpieza de techos y eliminación de trastos',
            'Puntos Críticos de Arrojo',
            'Limpieza de Vía Pública'
        ]
    },
    AREAS_VERDES: {
        nombre: 'Áreas Verdes y Ornato',
        icono: 'fa-tree',
        color: '#4ade80',
        colorLight: 'rgba(74, 222, 128, 0.15)',
        servicios: [
            'Poda de Árboles',
            'Corte de Grass',
            'Corte de grass',
            'Mantenimiento de Jardines',
            'Mantenimiento de jardines',
            'Siembra y Arborización',
            'Siembra de especies herbáceas',
            'Venta de Plantas (Vivero)',
            'Venta de troncos y ramas'
        ]
    },
    GESTION_AMBIENTAL: {
        nombre: 'Gestión y Fiscalización Ambiental',
        icono: 'fa-recycle',
        color: '#a3e635',
        colorLight: 'rgba(163, 230, 53, 0.15)',
        servicios: [
            'Programa Recicla',
            'Residuos Reciclables',
            'Residuos Orgánicos',
            'Venta de Compost',
            'Visitas Ecoparque Yachay Mayu',
            'Educación Ambiental',
            'Denuncia Arrojo Clandestino',
            'Control de Ruidos Molestos',
            'Inspección Sanitaria y Ambiental'
        ]
    },
    SERENAZGO: {
        nombre: 'Alerta Carmen (Serenazgo)',
        icono: 'fa-shield-halved',
        color: '#ef4444',
        colorLight: 'rgba(239, 68, 68, 0.15)',
        servicios: [
            '🚨 Emergencia SOS Serenazgo',
            'Alerta Carmen Serenazgo',
            'Auxilio Distrital Inmediato'
        ]
    }
};

// Clasificador inteligente de subgerencias (3 Subgerencias Oficiales)
window.obtenerSubgerenciaPorServicio = function(servicio, area, subarea) {
    const s = `${servicio || ''} ${area || ''} ${subarea || ''}`.toLowerCase();
    
    if (s.includes('poda') || s.includes('árbol') || s.includes('arbol') || s.includes('grass') || s.includes('jardin') || s.includes('jardín') || s.includes('siembra') || s.includes('herbácea') || s.includes('planta') || s.includes('vivero') || s.includes('tronco') || s.includes('rama') || s.includes('ornato')) {
        return 'AREAS_VERDES';
    }
    if (s.includes('recicla') || s.includes('reciclable') || s.includes('organico') || s.includes('orgánico') || s.includes('compost') || s.includes('ecoparque') || s.includes('yachay') || s.includes('educacion') || s.includes('educación') || s.includes('denuncia') || s.includes('ruido') || s.includes('fiscaliza') || s.includes('sancion') || s.includes('sanción') || s.includes('clandestino')) {
        return 'GESTION_AMBIENTAL';
    }
    return 'LIMPIEZA';
};

// Constante Oficial: Sede de Limpieza Pública de Carmen de la Legua Reynoso
window.SEDE_LIMPIEZA_PUBLICA = {
    nombre: "Sede de Limpieza Pública",
    lat: -12.037059,
    lng: -77.084233
};

// Puntos de Referencia Fijos e Institucionales en Carmen de la Legua Reynoso
window.PUNTOS_REFERENCIA_CARMEN = [
    {
        id: "sede-limpieza-central",
        esSedePrincipal: true,
        nombre: "Sede de Limpieza Pública (Base Central)",
        categoria: "Base Operativa",
        icono: "fa-building-shield",
        lat: -12.037059,
        lng: -77.084233,
        color: "#10b981",
        descripcion: "Sede central y maestranza general de recolección de residuos, camiones compactadores y despacho de cuadrillas de Carmen de la Legua Reynoso."
    },
    {
        nombre: "Mercado 1 de Mayo",
        categoria: "Mercado",
        icono: "fa-store",
        lat: -12.0418,
        lng: -77.0864,
        color: "#f59e0b",
        descripcion: "Mercado de abastos principal del distrito (Av. 1 de Mayo)."
    },
    {
        nombre: "Mercado 29 de Setiembre",
        categoria: "Mercado",
        icono: "fa-store",
        lat: -12.0415,
        lng: -77.0852,
        color: "#f59e0b",
        descripcion: "Mercado tradicional en Jr. 29 de Setiembre."
    },
    {
        nombre: "Mercado Reynoso",
        categoria: "Mercado",
        icono: "fa-store",
        lat: -12.0440,
        lng: -77.0848,
        color: "#f59e0b",
        descripcion: "Mercado de abastos en zona Reynoso (Av. Rep. de Panamá)."
    },
    {
        nombre: "Mercado San Rafael",
        categoria: "Mercado",
        icono: "fa-store",
        lat: -12.0428,
        lng: -77.0878,
        color: "#f59e0b",
        descripcion: "Comercio vecinal en Jr. Santos Chocano."
    },
    {
        nombre: "Ecoparque Municipal 'Yachay Mayu'",
        categoria: "Educación Ambiental",
        icono: "fa-seedling",
        lat: -12.0390,
        lng: -77.0875,
        color: "#4ade80",
        descripcion: "Centro demostrativo de educación ambiental, biohuerto y compostaje."
    },
    {
        nombre: "Vivero Municipal y Planta de Valorización",
        categoria: "Operaciones Ambientales",
        icono: "fa-tree",
        lat: -12.0445,
        lng: -77.0845,
        color: "#a3e635",
        descripcion: "Producción de especies ornamentales y valorización orgánica."
    },
    {
        nombre: "Plaza Principal Miguel Grau",
        categoria: "Plaza / Centro Cívico",
        icono: "fa-monument",
        lat: -12.0418,
        lng: -77.0858,
        color: "#38bdf8",
        descripcion: "Plaza Mayor y Sede de la Gerencia de Desarrollo Ambiental (GDA)."
    },
    {
        nombre: "Centro de Salud Carmen de la Legua",
        categoria: "Salud",
        icono: "fa-hospital",
        lat: -12.0425,
        lng: -77.0845,
        color: "#f43f5e",
        descripcion: "Centro de atención médica distrital (Jr. Independencia)."
    },
    {
        nombre: "Estadio Municipal",
        categoria: "Deporte / Recreación",
        icono: "fa-futbol",
        lat: -12.0432,
        lng: -77.0865,
        color: "#38bdf8",
        descripcion: "Complejo deportivo comunal."
    },
    // --- ♻️ PUNTOS LIMPIOS Y ESTACIONES DE RECICLAJE DISTRITALES ---
    {
        nombre: "Punto Limpio Boulevard López Pazos",
        categoria: "Punto Limpio",
        icono: "fa-recycle",
        lat: -12.0435,
        lng: -77.0844,
        color: "#10b981",
        descripcion: "Contenedores diferenciados para segregación de plástico PET, vidrio, latas y cartón."
    },
    {
        nombre: "Estación de Reciclaje Parque Infantil",
        categoria: "Punto Limpio",
        icono: "fa-recycle",
        lat: -12.0422,
        lng: -77.0860,
        color: "#10b981",
        descripcion: "Módulo verde de valorización vecinal en Av. Primero de Mayo."
    },
    {
        nombre: "Punto de Acopio RAEE Palacio Municipal",
        categoria: "Punto Limpio",
        icono: "fa-plug",
        lat: -12.0416,
        lng: -77.0856,
        color: "#06b6d4",
        descripcion: "Contenedor de Residuos de Aparatos Eléctricos y Electrónicos, baterías y luminarias."
    },
    {
        nombre: "Ecopunto Malecón Rímac / Morales Duárez",
        categoria: "Punto Limpio",
        icono: "fa-recycle",
        lat: -12.0375,
        lng: -77.0868,
        color: "#10b981",
        descripcion: "Estación de reciclaje ribereña para vecinos del Sector 2."
    },
    // --- ⚠️ PUNTOS CRÍTICOS DE ARROJO CLANDESTINO (FISCALIZACIÓN AMBIENTAL) ---
    {
        nombre: "Punto Crítico: Bajada Faucett c/ Morales Duárez",
        categoria: "Punto Crítico",
        icono: "fa-triangle-exclamation",
        lat: -12.0378,
        lng: -77.0902,
        color: "#ef4444",
        descripcion: "Zona de alta vigilancia por arrojo nocturno clandestino de desmonte y escombros de construcción."
    },
    {
        nombre: "Punto Crítico: Ribera Río Rímac (Sector Reynoso)",
        categoria: "Punto Crítico",
        icono: "fa-fire",
        lat: -12.0366,
        lng: -77.0848,
        color: "#ef4444",
        descripcion: "Monitoreo permanente de fiscalización por quema no autorizada y acumulación de basura en talud."
    },
    {
        nombre: "Punto Crítico: Jr. Bellavista c/ Av. Rep. de Panamá",
        categoria: "Punto Crítico",
        icono: "fa-triangle-exclamation",
        lat: -12.0450,
        lng: -77.0840,
        color: "#f59e0b",
        descripcion: "Fiscalización de talleres mecánicos y erradicación de chatarra en la vía pública."
    },
    {
        nombre: "Punto Crítico: Av. 1 de Mayo c/ Jr. Independencia",
        categoria: "Punto Crítico",
        icono: "fa-trash-can",
        lat: -12.0422,
        lng: -77.0848,
        color: "#f59e0b",
        descripcion: "Acumulación recurrente de residuos fuera del horario de recojo municipal."
    },
    {
        nombre: "Punto Crítico: Puente Bella Unión",
        categoria: "Punto Crítico",
        icono: "fa-shield-halved",
        lat: -12.0382,
        lng: -77.0832,
        color: "#ef4444",
        descripcion: "Foco crítico de tránsito interdistrital (Límite Callao-Lima) con patrullaje preventivo ambiental."
    },
    // --- 🏛️ SEDES & BASES OPERATIVAS DE APOYO ---
    {
        nombre: "Central de Videovigilancia y Cámaras C4",
        categoria: "Base Operativa",
        icono: "fa-video",
        lat: -12.0412,
        lng: -77.0855,
        color: "#8b5cf6",
        descripcion: "Monitoreo por cámaras de seguridad y reporte de focos de arrojo clandestino en tiempo real."
    },
    {
        nombre: "Maestranza y Patio de Maniobras Municipal",
        categoria: "Base Operativa",
        icono: "fa-truck",
        lat: -12.0455,
        lng: -77.0872,
        color: "#8b5cf6",
        descripcion: "Base logística de camiones compactadores, volquetes, cisternas y cuadrillas de barrido."
    },
    {
        nombre: "Comisaría PNP Carmen de la Legua",
        categoria: "Base Operativa",
        icono: "fa-building-shield",
        lat: -12.0420,
        lng: -77.0850,
        color: "#3b82f6",
        descripcion: "Soporte policial para operativos conjuntos de fiscalización ambiental y decomisos."
    }
];

// Polígonos Oficiales de los Sectores Operativos 1, 2 y 3 (Adaptados y Georreferenciados)
window.SECTORES_OFICIALES_CARMEN = [
    {
        id: "sector-1",
        nombre: "Sector 1 (Oeste / Faucett)",
        badge: "SECTOR 1",
        color: "#0284c7",
        strokeColor: "#38bdf8",
        center: [-12.0425, -77.0955],
        coords: [
            [-12.038840, -77.093537],
            [-12.039581, -77.097603],
            [-12.039728, -77.098220],
            [-12.039833, -77.098542],
            [-12.040132, -77.099078],
            [-12.040630, -77.098998],
            [-12.041805, -77.098950],
            [-12.042094, -77.098923],
            [-12.043840, -77.098756],
            [-12.045373, -77.098607],
            [-12.046058, -77.098513],
            [-12.045282, -77.096922],
            [-12.045006, -77.096359],
            [-12.044440, -77.095205],
            [-12.044437, -77.095077],
            [-12.043794, -77.093803],
            [-12.043269, -77.092764],
            [-12.042718, -77.091686],
            [-12.042286, -77.091973],
            [-12.041733, -77.092360],
            [-12.041628, -77.092427],
            [-12.040904, -77.092716],
            [-12.039942, -77.093084],
            [-12.039222, -77.093383]
        ]
    },
    {
        id: "sector-2",
        nombre: "Sector 2 (Norte / Morales Duárez)",
        badge: "SECTOR 2",
        color: "#16a34a",
        strokeColor: "#4ade80",
        center: [-12.0390, -77.0880],
        coords: [
            // Límite Oeste compartido con Sector 1
            [-12.042718, -77.091686],
            [-12.042286, -77.091973],
            [-12.041733, -77.092360],
            [-12.041628, -77.092427],
            [-12.040904, -77.092716],
            [-12.039942, -77.093084],
            [-12.039222, -77.093383],
            [-12.038840, -77.093537],
            // Borde Norte (Morales Duárez / Río Rímac)
            [-12.038584, -77.092230],
            [-12.038395, -77.091249],
            [-12.038381, -77.091133],
            [-12.038292, -77.090679],
            [-12.038124, -77.089798],
            [-12.037949, -77.088890],
            [-12.037838, -77.088306],
            [-12.037682, -77.087490],
            [-12.037535, -77.086703],
            [-12.037183, -77.084906],
            [-12.037005, -77.083929],
            [-12.036811, -77.082947],
            // Borde Este
            [-12.038022, -77.082797],
            [-12.039108, -77.082669],
            // Límite Sur compartido con Sector 3 (hacia el oeste)
            [-12.039201, -77.083209],
            [-12.039256, -77.083496],
            [-12.039359, -77.083954],
            [-12.039529, -77.084713],
            [-12.039917, -77.085829],
            [-12.040418, -77.086926],
            [-12.040748, -77.087604],
            [-12.040773, -77.087606],
            [-12.040800, -77.087586],
            [-12.041495, -77.089133],
            [-12.041495, -77.089267]
        ]
    },
    {
        id: "sector-3",
        nombre: "Sector 3 (Sur / Reynoso - Centro)",
        badge: "SECTOR 3",
        color: "#65a30d",
        strokeColor: "#a3e635",
        center: [-12.0430, -77.0855],
        coords: [
            // Borde Norte compartido con Sector 2 (hacia el este)
            [-12.040800, -77.087586],
            [-12.040773, -77.087606],
            [-12.040748, -77.087604],
            [-12.040418, -77.086926],
            [-12.039917, -77.085829],
            [-12.039529, -77.084713],
            [-12.039359, -77.083954],
            [-12.039256, -77.083496],
            [-12.039201, -77.083209],
            // Borde Este de Carmen de la Legua (hacia el sur)
            [-12.039999, -77.083144],
            [-12.040996, -77.083056],
            [-12.042201, -77.082952],
            [-12.044989, -77.082701],
            // Borde Sur
            [-12.045185, -77.084777],
            [-12.044225, -77.084858],
            [-12.042859, -77.084970],
            [-12.042376, -77.085018],
            [-12.042442, -77.085834],
            [-12.044089, -77.085686],
            [-12.044239, -77.087336],
            // Borde Oeste (hacia el norte)
            [-12.042829, -77.087464],
            [-12.041187, -77.087611],
            [-12.041001, -77.087614],
            [-12.040915, -77.087592]
        ]
    }
];

// ============================================================================
// 📱 UTILIDADES OFICIALES DE COMUNICACIÓN VECINAL (WHATSAPP & LLAMADAS)
// Gerencia de Desarrollo Ambiental - MCLR
// ============================================================================

window.sanearNumeroWhatsapp = function(tel) {
    if (!tel) return '';
    let limpio = String(tel).replace(/\D/g, '');
    if (limpio.startsWith('51') && limpio.length === 11) {
        return limpio;
    }
    if (limpio.length === 9) {
        return '51' + limpio;
    }
    return limpio;
};

window.generarMensajeWhatsappSegunEstado = function(s) {
    if (!s) return '';
    const nombre = (s.nombre || 'Vecino(a)').trim();
    const ticket = s.ticket ? s.ticket.toUpperCase() : `#${s.id}`;
    const servicio = (s.tipo_servicio || 'Atención Ambiental').trim();
    const estado = (s.estado || 'Pendiente').trim();
    const cuadrilla = (s.cuadrilla && s.cuadrilla !== 'Sin Asignar' ? s.cuadrilla : '').trim();

    const estLower = estado.toLowerCase();

    if (estLower === 'pendiente') {
        return `Hola *${nombre}*, le saluda la Municipalidad de Carmen de la Legua. Su solicitud *${ticket}* (*${servicio}*) está *REGISTRADA*. Pronto coordinaremos su atención.`;
    } 
    
    if (estLower.includes('proceso') || estLower.includes('cuadrilla') || estLower.includes('ruta')) {
        const infoCuadrilla = cuadrilla ? ` (Cuadrilla: ${cuadrilla})` : '';
        return `Hola *${nombre}*, de la Municipalidad de Carmen de la Legua. Su solicitud *${ticket}* (*${servicio}*) está *EN PROCESO* de atención${infoCuadrilla}.`;
    } 
    
    if (estLower.includes('completado') || estLower.includes('atendido') || estLower.includes('resuelto')) {
        return `Hola *${nombre}*, de la Municipalidad de Carmen de la Legua. Su solicitud *${ticket}* (*${servicio}*) ya fue *ATENDIDA Y COMPLETADA*. ¡Gracias por su reporte!`;
    }

    return `Hola *${nombre}*, de la Municipalidad de Carmen de la Legua. Su solicitud *${ticket}* (*${servicio}*) se encuentra en estado: *${estado}*.`;
};

window.generarUrlWhatsappSolicitud = function(s) {
    if (!s || !s.contacto) return '';
    const num = window.sanearNumeroWhatsapp(s.contacto);
    if (!num) return '';
    const msg = window.generarMensajeWhatsappSegunEstado(s);
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
};

window.contactarVecinoLlamadaYWhatsapp = function(event, id) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const s = (window.dataGlobalSolicitudes || []).find(x => x.id === id);
    if (!s || !s.contacto) return;

    const urlWa = window.generarUrlWhatsappSolicitud(s);
    const telLimpio = String(s.contacto).replace(/\D/g, '');

    // 1. Abrir WhatsApp con el mensaje adaptado al estado y con nombre del vecino
    if (urlWa) {
        window.open(urlWa, '_blank');
    }

    // 2. Disparar llamada telefónica
    if (telLimpio) {
        setTimeout(() => {
            window.location.href = `tel:${telLimpio}`;
        }, 150);
    }
};

