// ══════════════════════════════════════════════════════════════════
// VISOR STREET VIEW 360° — GOOGLE MAPS OFICIAL
// ══════════════════════════════════════════════════════════════════
window.abrirStreetViewGlobal = function(lat, lng, nombre) {
    const numLat = parseFloat(lat) || -12.039467;
    const numLng = parseFloat(lng) || -77.090185;
    const url = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${numLat},${numLng}`;
    window.open(url, '_blank');
};

// Delegación global para botones de street view
document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest && (ev.target.closest('.btn-open-streetview') || ev.target.closest('#btn-open-streetview-direct'));
    if (btn) {
        ev.preventDefault();
        ev.stopPropagation();
        const lat = parseFloat(btn.getAttribute('data-lat')) || -12.039467;
        const lng = parseFloat(btn.getAttribute('data-lng')) || -77.090185;
        const sede = btn.getAttribute('data-sede') || 'PALACIO MUNICIPAL';
        window.abrirStreetViewGlobal(lat, lng, sede);
    }
}, true);

// Generador de plantilla HTML para popups de sedes con enlace a Google Maps 360°
function generarPopupSedeHTML(sedeNombre, info, totalGente = 0, miniGraficoHTML = '', nombreFiltro = 'Todo el Personal') {
    const badgeStyle = totalGente === 0 ? 'background: #64748b; color: white;' : `background: ${info.color}20; color: ${info.color};`;
    return `
        <div class="sede-popup-content" style="color: var(--text-primary); font-family: 'Inter', system-ui, sans-serif; min-width: 220px; padding: 2px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 5px; border-bottom: 1px solid var(--border-color); padding-bottom: 5px;">
                <h3 style="margin: 0; color: ${info.color}; font-size: 13.5px; font-weight: 700;">${sedeNombre}</h3>
                <span style="font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 4px; ${badgeStyle}">${totalGente > 0 ? `${totalGente} ef.` : 'Sede Activa'}</span>
            </div>
            <p style="margin: 0 0 6px 0; font-size: 11px; color: var(--text-secondary); line-height: 1.4;">${info.address}</p>
            <div style="font-size: 10px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; margin-bottom: 7px;">
                <i class="fa-solid fa-location-crosshairs"></i> ${info.lat.toFixed(6)}, ${info.lng.toFixed(6)}
            </div>
            ${miniGraficoHTML ? `<div style="margin-top: 6px; margin-bottom: 8px;"><strong style="font-size: 10px; color: var(--text-muted); display: block; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.04em;">Top Áreas (${nombreFiltro})</strong>${miniGraficoHTML}</div>` : ''}
            <div style="margin-top: 8px;">
                <a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${info.lat},${info.lng}" target="_blank" style="width: 100%; box-sizing: border-box; text-decoration: none; padding: 7px 10px; background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; border-radius: 6px; font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 6px rgba(37,99,235,0.35);">
                    <i class="fa-solid fa-street-view"></i> Ver en Google Maps 360°
                </a>
            </div>
        </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    // CAPAS BASE DEL MAPA
    const layerSatelite = L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'], attribution: '&copy; Google'
    });
    // CARTO dark_all ahora exige API key; Esri Dark Gray es gratuito y sin key
    const layerOscuroBase = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20, maxNativeZoom: 16, attribution: '&copy; Esri'
    });
    const layerOscuroEtiquetas = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20, maxNativeZoom: 16
    });
    const layerOscuro = L.layerGroup([layerOscuroBase, layerOscuroEtiquetas]);
    const layerTrafico = L.tileLayer('https://{s}.google.com/vt/lyrs=m@221097413,traffic&x={x}&y={y}&z={z}', {
        maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'], attribution: '&copy; Google Traffic'
    });

    window.mapaLeaflet = L.map('mapa-sedes', {
        center: [-12.0415, -77.0910], 
        zoom: 15.5,
        layers: [layerSatelite]
    });

    // Control de Capas en el mapa
    L.control.layers({
        "🛰️ Vista Satélite (HD)": layerSatelite,
        "🌙 Modo Oscuro (Noche)": layerOscuro,
        "🚗 Calles + Tráfico Vivo": layerTrafico
    }, null, {position: 'topright'}).addTo(window.mapaLeaflet);

    // Sincronización automática de capa base con Modo Oscuro / Modo Claro
    window.sincronizarTemaMapa = function() {
        if (!window.mapaLeaflet) return;
        const isDark = document.body.classList.contains('dark-theme') || document.documentElement.classList.contains('dark-theme');
        if (isDark) {
            if (window.mapaLeaflet.hasLayer(layerSatelite)) window.mapaLeaflet.removeLayer(layerSatelite);
            if (!window.mapaLeaflet.hasLayer(layerOscuro)) window.mapaLeaflet.addLayer(layerOscuro);
        } else {
            if (window.mapaLeaflet.hasLayer(layerOscuro)) window.mapaLeaflet.removeLayer(layerOscuro);
            if (!window.mapaLeaflet.hasLayer(layerSatelite)) window.mapaLeaflet.addLayer(layerSatelite);
        }
    };

    // Sincronizar inmediatamente
    window.sincronizarTemaMapa();

    // Observador reactivo ante alternancia de tema (Modo Claro / Modo Oscuro)
    try {
        const obs = new MutationObserver(() => window.sincronizarTemaMapa());
        obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } catch(e) {}

    // Ubicaciones exactas y actualizadas de las sedes físicas de Carmen de La Legua - Reynoso, Callao
    const sedesGeografia = {
        'PALACIO MUNICIPAL': { 
            lat: -12.039467, 
            lng: -77.090185, 
            address: 'Av. 1 de Mayo 898, Carmen de La Legua - Reynoso (Sede Central)', 
            icon: 'fa-building-columns', 
            color: '#3b82f6' 
        },
        'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO': { 
            lat: -12.043512, 
            lng: -77.098388, 
            address: 'Central de Emergencias, Serenazgo CECOM y Monitoreo', 
            icon: 'fa-shield-halved', 
            color: '#8b5cf6' 
        },
        'BASE DE FISCALIZACIÓN Y CONTROL': { 
            lat: -12.041850, 
            lng: -77.093200, 
            address: 'Jr. Independencia / Base de Fiscalización y Control Urbano', 
            icon: 'fa-scale-balanced', 
            color: '#ef4444' 
        },
        'MAESTRANZA Y SERVICIOS PÚBLICOS': { 
            lat: -12.036764, 
            lng: -77.082957, 
            address: 'Av. Morales Duárez cdra 11, Maestranza y Limpieza Pública', 
            icon: 'fa-truck-front', 
            color: '#06b6d4' 
        },
        'CASA DE LA CULTURA': { 
            lat: -12.040163, 
            lng: -77.096595, 
            address: 'Av. José López Pazos 287, Carmen de La Legua (Cultura y Deportes)', 
            icon: 'fa-masks-theater', 
            color: '#f59e0b' 
        },
        'SEDE VILLA SEÑOR DE LOS MILAGROS': { 
            lat: -12.042009, 
            lng: -77.085862, 
            address: 'Jr. Pacífico / Villa Señor de los Milagros (Salud y Programas Sociales)', 
            icon: 'fa-house-user', 
            color: '#10b981' 
        }
    };
    window.sedesGeografia = sedesGeografia;

    window.normalizarSedeMapa = function(sedeRaw) {
        const s = (sedeRaw || '').toString().trim().toUpperCase();
        if (s.includes('SERENAZGO') || s.includes('SEGURIDAD') || s.includes('CECOM')) {
            return 'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO';
        }
        if (s.includes('FISCALIZACION') || s.includes('FISCALIZACIÓN') || s.includes('CONTROL')) {
            return 'BASE DE FISCALIZACIÓN Y CONTROL';
        }
        if (s.includes('MAESTRANZA') || s.includes('LIMPIEZA') || s.includes('SERVICIOS PÚBLICOS')) {
            return 'MAESTRANZA Y SERVICIOS PÚBLICOS';
        }
        if (s.includes('CULTURA') || s.includes('DEPORT') || s.includes('COMPLEJO')) {
            return 'CASA DE LA CULTURA';
        }
        if (s.includes('VILLA') || s.includes('MILAGROS') || s.includes('POLICLINICO') || s.includes('POLICLÍNICO')) {
            return 'SEDE VILLA SEÑOR DE LOS MILAGROS';
        }
        return 'PALACIO MUNICIPAL';
    };

    const networkGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.mapBounds = [];

    // Crear marcadores y elementos base con animación elástica escalonada
    let sedeIndex = 0;
    Object.keys(sedesGeografia).forEach(sede => {
        const info = sedesGeografia[sede];
        window.mapBounds.push([info.lat, info.lng]);
        const markerDelay = (sedeIndex * 0.1).toFixed(2);
        
        const customIcon = L.divIcon({
            className: 'custom-map-icon',
            html: `<div class="c3-marker-animated" style="--marker-delay: ${markerDelay}s; background-color: ${info.color}; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2.5px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.45); font-size: 14px; cursor: pointer; transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);"><i class="fa-solid ${info.icon}"></i></div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
            popupAnchor: [0, -17]
        });

        const marker = L.marker([info.lat, info.lng], {icon: customIcon}).addTo(window.mapaLeaflet);
        // Popup completo inicial con Street View 360° disponible desde el primer segundo
        marker.bindPopup(generarPopupSedeHTML(sede, info, 0, '', 'Todo el Personal'));
        window.mapMarkers[sede] = marker;

        const circulo = L.circle([info.lat, info.lng], {
            color: info.color, fillColor: info.color, fillOpacity: 0.14,
            radius: 170, weight: 1.8, dashArray: '4, 4'
        }).addTo(networkGroup);
        window.coverageCircles[sede] = circulo;

        if (sede !== 'PALACIO MUNICIPAL') {
            L.polyline([[sedesGeografia['PALACIO MUNICIPAL'].lat, sedesGeografia['PALACIO MUNICIPAL'].lng], [info.lat, info.lng]], {
                color: 'rgba(255, 255, 255, 0.45)', weight: 1.8, dashArray: '4, 6'
            }).addTo(networkGroup);
        }
        sedeIndex++;
    });

    // ── DEFINICIÓN Y UNIÓN DE LOS 3 SECTORES DEL DISTRITO ──
    // Sector 1: Zona Norte / Más Arriba (Morales Duárez - Río Rímac, 45 vértices)
    const sector1Coords = [
        [-12.042741, -77.091644],
        [-12.042295, -77.090828],
        [-12.041912, -77.090002],
        [-12.041504, -77.089263],
        [-12.041520, -77.089227],
        [-12.041519, -77.089176],
        [-12.041470, -77.089072],
        [-12.041388, -77.088884],
        [-12.041150, -77.088417],
        [-12.040892, -77.087930],
        [-12.040741, -77.087626],
        [-12.040626, -77.087637],
        [-12.040567, -77.087602],
        [-12.040543, -77.087545],
        [-12.040564, -77.087504],
        [-12.040597, -77.087485],
        [-12.040535, -77.087356],
        [-12.040371, -77.087059],
        [-12.040097, -77.086532],
        [-12.039785, -77.085756],
        [-12.039467, -77.084724],
        [-12.039226, -77.083619],
        [-12.039054, -77.082700],
        [-12.038680, -77.082763],
        [-12.038182, -77.082814],
        [-12.037604, -77.082848],
        [-12.037478, -77.082868],
        [-12.036971, -77.082931],
        [-12.036802, -77.082953],
        [-12.036372, -77.083031],
        [-12.036600, -77.084493],
        [-12.037222, -77.086832],
        [-12.037977, -77.091054],
        [-12.038439, -77.093575],
        [-12.038827, -77.093505],
        [-12.039008, -77.093457],
        [-12.039086, -77.093452],
        [-12.039507, -77.093275],
        [-12.040035, -77.093088],
        [-12.040573, -77.092856],
        [-12.041073, -77.092631],
        [-12.041633, -77.092424],
        [-12.041822, -77.092279],
        [-12.042003, -77.092144],
        [-12.042329, -77.091917]
    ];

    // Sector 2: Zona Suroeste / Más Abajo (Faucett - López Pazos, 36 vértices)
    const sector2Coords = [
        [-12.039457, -77.099165],
        [-12.040160, -77.099111],
        [-12.040569, -77.098988],
        [-12.041529, -77.098934],
        [-12.042878, -77.098816],
        [-12.044499, -77.098639],
        [-12.044913, -77.098577],
        [-12.045257, -77.098610],
        [-12.046054, -77.098518],
        [-12.045923, -77.098154],
        [-12.045663, -77.097612],
        [-12.045383, -77.097081],
        [-12.045102, -77.096536],
        [-12.044811, -77.095957],
        [-12.044601, -77.095522],
        [-12.044444, -77.095198],
        [-12.044411, -77.095127],
        [-12.044421, -77.095058],
        [-12.044298, -77.094801],
        [-12.043846, -77.093902],
        [-12.043495, -77.093232],
        [-12.043354, -77.092878],
        [-12.043048, -77.092277],
        [-12.042733, -77.091668],
        [-12.042445, -77.091850],
        [-12.042138, -77.092057],
        [-12.041978, -77.092156],
        [-12.041639, -77.092419],
        [-12.041070, -77.092634],
        [-12.040580, -77.092851],
        [-12.040043, -77.093087],
        [-12.039513, -77.093273],
        [-12.039088, -77.093448],
        [-12.038999, -77.093465],
        [-12.038825, -77.093512],
        [-12.038271, -77.093688]
    ];

    // Sector 3: Zona Sureste (Reynoso - Villa, 51 vértices exactos)
    const sector3Coords = [
        [-12.041393, -77.088889],
        [-12.040921, -77.087996],
        [-12.040727, -77.087634],
        [-12.040611, -77.087639],
        [-12.040559, -77.087599],
        [-12.040544, -77.087543],
        [-12.040585, -77.087489],
        [-12.040210, -77.086760],
        [-12.040088, -77.086538],
        [-12.039912, -77.086106],
        [-12.039770, -77.085771],
        [-12.039652, -77.085386],
        [-12.039488, -77.084895],
        [-12.039326, -77.084336],
        [-12.039222, -77.083877],
        [-12.039166, -77.083545],
        [-12.039083, -77.082982],
        [-12.039042, -77.082736],
        [-12.039061, -77.082664],
        [-12.039192, -77.082633],
        [-12.039250, -77.083012],
        [-12.039260, -77.083269],
        [-12.039326, -77.083282],
        [-12.039366, -77.083232],
        [-12.039566, -77.083200],
        [-12.040088, -77.083155],
        [-12.040517, -77.083121],
        [-12.040988, -77.083084],
        [-12.041531, -77.083035],
        [-12.042003, -77.082980],
        [-12.043185, -77.082864],
        [-12.044457, -77.082744],
        [-12.045026, -77.082703],
        [-12.045077, -77.083275],
        [-12.045128, -77.083841],
        [-12.045191, -77.084740],
        [-12.044194, -77.084852],
        [-12.043281, -77.084928],
        [-12.042760, -77.084984],
        [-12.042610, -77.085013],
        [-12.042680, -77.085798],
        [-12.043468, -77.085724],
        [-12.043735, -77.085695],
        [-12.044097, -77.085700],
        [-12.044310, -77.085671],
        [-12.044465, -77.087296],
        [-12.043308, -77.087401],
        [-12.042825, -77.087452],
        [-12.042959, -77.088672],
        [-12.041862, -77.088790],
        [-12.041545, -77.088814]
    ];

    // Contorno exterior unificado que rodea todo Carmen de la Legua Reynoso
    const contornoDistritoCoords = [
        // Límite Norte (Sector 1 - Morales Duárez / Río Rímac de Oeste a Este)
        [-12.038439, -77.093575],
        [-12.037977, -77.091054],
        [-12.037222, -77.086832],
        [-12.036600, -77.084493],
        [-12.036372, -77.083031],
        [-12.036802, -77.082953],
        [-12.036971, -77.082931],
        [-12.037478, -77.082868],
        [-12.037604, -77.082848],
        [-12.038182, -77.082814],
        [-12.038680, -77.082763],
        [-12.039054, -77.082700],
        [-12.039042, -77.082736],
        [-12.039061, -77.082664],
        [-12.039192, -77.082633],
        
        // Límite Este (Sector 3 - Borde con Cercado de Lima de Norte a Sur)
        [-12.039250, -77.083012],
        [-12.039260, -77.083269],
        [-12.039326, -77.083282],
        [-12.039366, -77.083232],
        [-12.039566, -77.083200],
        [-12.040088, -77.083155],
        [-12.040517, -77.083121],
        [-12.040988, -77.083084],
        [-12.041531, -77.083035],
        [-12.042003, -77.082980],
        [-12.043185, -77.082864],
        [-12.044457, -77.082744],
        [-12.045026, -77.082703],

        // Límite Sur (Sector 3 y Sector 2 - Borde con Bellavista / Av. Argentina)
        [-12.045077, -77.083275],
        [-12.045128, -77.083841],
        [-12.045191, -77.084740],
        [-12.044194, -77.084852],
        [-12.043281, -77.084928],
        [-12.042760, -77.084984],
        [-12.042610, -77.085013],
        [-12.042680, -77.085798],
        [-12.043468, -77.085724],
        [-12.043735, -77.085695],
        [-12.044097, -77.085700],
        [-12.044310, -77.085671],
        [-12.044465, -77.087296],
        [-12.043308, -77.087401],
        [-12.042825, -77.087452],
        [-12.042959, -77.088672],
        [-12.041862, -77.088790],
        [-12.041545, -77.088814],
        [-12.042741, -77.091644],
        [-12.042733, -77.091668],
        [-12.043048, -77.092277],
        [-12.043354, -77.092878],
        [-12.043495, -77.093232],
        [-12.043846, -77.093902],
        [-12.044298, -77.094801],
        [-12.044421, -77.095058],
        [-12.044411, -77.095127],
        [-12.044444, -77.095198],
        [-12.044601, -77.095522],
        [-12.044811, -77.095957],
        [-12.045102, -77.096536],
        [-12.045383, -77.097081],
        [-12.045663, -77.097612],
        [-12.045923, -77.098154],
        [-12.046054, -77.098518],

        // Límite Oeste (Sector 2 - Av. Elmer Faucett de Sur a Norte)
        [-12.045257, -77.098610],
        [-12.044913, -77.098577],
        [-12.044499, -77.098639],
        [-12.042878, -77.098816],
        [-12.041529, -77.098934],
        [-12.040569, -77.098988],
        [-12.040160, -77.099111],
        [-12.039457, -77.099165],
        [-12.038271, -77.093688]
    ];

    // Capas de Sectores y Distrito
    const sectoresGroup = L.layerGroup().addTo(window.mapaLeaflet);
    const distritoGroup = L.layerGroup(); // Inicialmente apagado hasta pulsar el botón

    // Polígono Sector 1 (Azul / Arriba / Morales Duárez)
    const polySector1 = L.polygon(sector1Coords, {
        color: '#38bdf8',
        fillColor: '#0284c7',
        fillOpacity: 0.18,
        weight: 2.2,
        dashArray: '5, 5'
    }).addTo(sectoresGroup);
    polySector1.bindTooltip("<strong>Sector 1</strong> (Zona Norte / Morales Duárez)<br><span style='font-size:10px;'>45 vértices perimetrales</span>", {
        className: 'sector-badge-tooltip',
        sticky: true
    });

    // Polígono Sector 2 (Cyan-Verde / Abajo / Faucett)
    const polySector2 = L.polygon(sector2Coords, {
        color: '#34d399',
        fillColor: '#059669',
        fillOpacity: 0.18,
        weight: 2.2,
        dashArray: '5, 5'
    }).addTo(sectoresGroup);
    polySector2.bindTooltip("<strong>Sector 2</strong> (Zona Suroeste / Faucett)<br><span style='font-size:10px;'>36 vértices perimetrales</span>", {
        className: 'sector-badge-tooltip',
        sticky: true
    });

    // Polígono Sector 3 (Ámbar-Naranja / Sureste / Reynoso)
    const polySector3 = L.polygon(sector3Coords, {
        color: '#fbbf24',
        fillColor: '#d97706',
        fillOpacity: 0.18,
        weight: 2.2,
        dashArray: '5, 5'
    }).addTo(sectoresGroup);
    polySector3.bindTooltip("<strong>Sector 3</strong> (Zona Sureste / Reynoso - Villa)<br><span style='font-size:10px;'>51 vértices perimetrales</span>", {
        className: 'sector-badge-tooltip',
        sticky: true
    });

    // Polígono del Distrito Completo (Contorno general con brillo)
    const polyDistrito = L.polygon(contornoDistritoCoords, {
        color: '#a855f7',
        fillColor: '#9333ea',
        fillOpacity: 0.14,
        weight: 3.5,
        dashArray: '6, 6'
    }).addTo(distritoGroup);
    polyDistrito.bindTooltip("<strong>Carmen de La Legua Reynoso</strong><br><span style='font-size:10px;'>Límite Distrital Completo</span>", {
        className: 'sector-badge-tooltip',
        sticky: true
    });

    // Botón Pequeño 1: Mostrar / Ocultar Sectores
    const btnToggleSectores = document.getElementById('btn-toggle-sectores');
    if (btnToggleSectores) {
        btnToggleSectores.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.mapaLeaflet.hasLayer(sectoresGroup)) {
                window.mapaLeaflet.removeLayer(sectoresGroup);
                btnToggleSectores.classList.remove('active');
            } else {
                sectoresGroup.addTo(window.mapaLeaflet);
                btnToggleSectores.classList.add('active');
            }
        });
    }

    // Botón Pequeño 2: Marcar y enfocar todo Carmen de la Legua Reynoso
    const btnToggleDistrito = document.getElementById('btn-toggle-distrito');
    if (btnToggleDistrito) {
        btnToggleDistrito.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.mapaLeaflet.hasLayer(distritoGroup)) {
                window.mapaLeaflet.removeLayer(distritoGroup);
                btnToggleDistrito.classList.remove('active');
            } else {
                distritoGroup.addTo(window.mapaLeaflet);
                btnToggleDistrito.classList.add('active');
                if (polyDistrito) {
                    window.mapaLeaflet.fitBounds(polyDistrito.getBounds(), {
                        padding: [35, 35],
                        animate: true,
                        duration: 1
                    });
                }
            }
        });
    }

    // Configurar Botones del Panel Flotante de Efectivos
    const filterBtns = document.querySelectorAll('.map-filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const filtro = this.getAttribute('data-filter');
            const masterList = window.masterDataPersonal || window.dataGlobalPersonal || window.personas || [];
            let dataFiltrada = masterList;
            
            if (filtro === 'SEGURIDAD CIUDADANA') {
                dataFiltrada = masterList.filter(p => ((p['AREA']||p['ÁREA']||'') + ' ' + (p['CARGO']||'')).toUpperCase().includes('SEGURIDAD'));
            } else if (filtro === 'LIMPIEZA PUBLICA') {
                dataFiltrada = masterList.filter(p => ((p['AREA']||p['ÁREA']||'') + ' ' + (p['CARGO']||'')).toUpperCase().includes('LIMPIEZA'));
            } else if (filtro === 'ADMINISTRATIVO') {
                dataFiltrada = masterList.filter(p => {
                    const a = ((p['AREA']||p['ÁREA']||'') + ' ' + (p['CARGO']||'')).toUpperCase();
                    return !a.includes('SEGURIDAD') && !a.includes('LIMPIEZA');
                });
            }
            
            window.actualizarMapa(dataFiltrada, filtro === 'TODOS' ? 'General' : this.innerText.trim());
            if (window.renderizarDashboard) {
                window.renderizarDashboard(dataFiltrada, { skipMapa: true });
            }
        });
    });

    // ── VENTANA FLOTANTE DE COORDENADAS MULTIPUNTO EN ORDEN (SELECCIÓN LIMPIA) ──
    const coordWindow = document.getElementById('map-coord-window');
    const coordPointsListEl = document.getElementById('coord-points-list');
    const coordWinCount = document.getElementById('coord-win-count');
    const btnCopyAllCoords = document.getElementById('btn-copy-all-coords');
    const btnClearCoordsWin = document.getElementById('btn-clear-coords-win');
    const btnToggleCoordWin = document.getElementById('btn-toggle-coord-win');
    const coordInput = document.getElementById('coord-input');
    const btnGotoCoord = document.getElementById('btn-goto-coord');
    const copyBadge = document.getElementById('coord-copy-badge');

    // Lista ordenada de puntos registrados: array de { id, marker, lat, lng, coordStr, num }
    window.coordPuntosList = window.coordPuntosList || [];

    // Función para crear/actualizar el icono numerado de cada punto
    function crearIconoPunto(numero) {
        const colorHue = numero % 2 === 0 ? '#0284c7' : '#2563eb';
        return L.divIcon({
            className: 'custom-temp-icon',
            html: `<div style="background:linear-gradient(135deg, ${colorHue}, #1d4ed8);color:white;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.5);font-size:10px;font-weight:800;font-family:'JetBrains Mono',monospace;cursor:pointer;">#${numero}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });
    }

    // Muestra feedback sutil de copiado
    function mostrarFeedbackCopia() {
        if (!copyBadge) return;
        copyBadge.style.display = 'flex';
        copyBadge.classList.add('show');
        setTimeout(() => {
            copyBadge.classList.remove('show');
            setTimeout(() => { if (copyBadge) copyBadge.style.display = 'none'; }, 200);
        }, 1500);
    }

    // Renderiza la lista completa de puntos dentro del panel en orden estricto
    function renderListaPuntosVentana() {
        if (!coordPointsListEl) return;

        const total = window.coordPuntosList.length;

        // Actualizar contador
        if (coordWinCount) {
            coordWinCount.textContent = `${total} pt${total === 1 ? '' : 's'}`;
        }

        // Mostrar / ocultar botones de acción grupal
        if (btnCopyAllCoords) btnCopyAllCoords.style.display = total > 0 ? 'inline-flex' : 'none';
        if (btnClearCoordsWin) btnClearCoordsWin.style.display = total > 0 ? 'inline-flex' : 'none';

        // Si no hay puntos, mostrar estado vacío
        if (total === 0) {
            coordPointsListEl.innerHTML = `
                <div class="coord-empty-state">
                    <i class="fa-solid fa-location-dot"></i>
                    <span>Presiona <strong>Iniciar</strong> y haz clic en el mapa para registrar puntos.</span>
                </div>
            `;
            return;
        }

        // Construir filas ordenadas
        let html = '';
        window.coordPuntosList.forEach((pt, index) => {
            const num = index + 1;
            pt.num = num;
            if (pt.marker) {
                pt.marker.setIcon(crearIconoPunto(num));
            }

            html += `
                <div class="coord-point-item" data-point-id="${pt.id}">
                    <span class="coord-point-num">#${num}</span>
                    <span class="coord-point-text" title="Clic para centrar en el mapa">${pt.coordStr}</span>
                    <div class="coord-point-tools">
                        <button type="button" class="coord-item-btn btn-focus-point" data-point-id="${pt.id}" title="Centrar mapa en este punto">
                            <i class="fa-solid fa-crosshairs"></i>
                        </button>
                        <button type="button" class="coord-item-btn btn-copy-single" data-point-id="${pt.id}" title="Copiar coordenada">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                        <button type="button" class="coord-item-btn btn-del btn-del-single" data-point-id="${pt.id}" title="Eliminar punto">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>
            `;
        });

        coordPointsListEl.innerHTML = html;

        // Auto-scroll al último punto
        coordPointsListEl.scrollTop = coordPointsListEl.scrollHeight;

        // Asignar eventos interactivos a cada fila
        coordPointsListEl.querySelectorAll('.coord-point-item').forEach(row => {
            const id = row.getAttribute('data-point-id');
            const pt = window.coordPuntosList.find(p => p.id === id);
            if (!pt) return;

            // Clic en el texto o fila para centrar mapa
            const textEl = row.querySelector('.coord-point-text');
            if (textEl) {
                textEl.addEventListener('click', () => {
                    if (window.mapaLeaflet) {
                        window.mapaLeaflet.panTo([pt.lat, pt.lng]);
                    }
                });
            }

            // Botón centrar
            const btnFocus = row.querySelector('.btn-focus-point');
            if (btnFocus) {
                btnFocus.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.mapaLeaflet) {
                        window.mapaLeaflet.panTo([pt.lat, pt.lng]);
                    }
                });
            }

            // Botón copiar individual
            const btnCopy = row.querySelector('.btn-copy-single');
            if (btnCopy) {
                btnCopy.addEventListener('click', (e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(pt.coordStr).then(() => {
                        mostrarFeedbackCopia();
                    });
                });
            }

            // Botón eliminar individual
            const btnDel = row.querySelector('.btn-del-single');
            if (btnDel) {
                btnDel.addEventListener('click', (e) => {
                    e.stopPropagation();
                    eliminarPuntoCoordenada(pt.id);
                });
            }
        });
    }

    // Agregar nuevo punto en orden (Puntero silencioso: solo selecciona, sin mensajes ni popups)
    function agregarPuntoCoordenada(lat, lng, volar = false) {
        const numLat = parseFloat(lat);
        const numLng = parseFloat(lng);
        if (isNaN(numLat) || isNaN(numLng)) return;

        const num = window.coordPuntosList.length + 1;
        const coordStr = `${numLat.toFixed(6)}, ${numLng.toFixed(6)}`;
        const pointId = 'pt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

        // Marcador limpio sin popups invasivos
        const pointMarker = L.marker([numLat, numLng], {
            icon: crearIconoPunto(num),
            title: `Punto #${num}: ${coordStr}`
        }).addTo(window.mapaLeaflet);

        // Al hacer clic en el marcador, resalta y enfoca en la ventanita (sin abrir popups molestos)
        pointMarker.on('click', (ev) => {
            L.DomEvent.stopPropagation(ev);
            if (window.mapaLeaflet) window.mapaLeaflet.panTo([numLat, numLng]);
            const targetRow = coordPointsListEl ? coordPointsListEl.querySelector(`[data-point-id="${pointId}"]`) : null;
            if (targetRow) {
                targetRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                targetRow.style.background = 'rgba(2, 132, 199, 0.25)';
                setTimeout(() => targetRow.style.removeProperty('background'), 1000);
            }
        });

        // Registrar punto en la lista secuencial
        window.coordPuntosList.push({
            id: pointId,
            marker: pointMarker,
            lat: numLat,
            lng: numLng,
            coordStr: coordStr,
            num: num
        });

        // Asegurar que la ventanita no esté minimizada si el usuario agrega puntos
        if (coordWindow && coordWindow.classList.contains('minimized')) {
            coordWindow.classList.remove('minimized');
            if (btnToggleCoordWin) btnToggleCoordWin.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
        }

        renderListaPuntosVentana();

        if (volar && window.mapaLeaflet) {
            window.mapaLeaflet.flyTo([numLat, numLng], 18, { animate: true, duration: 1 });
        }
    }

    // Eliminar un punto individual y re-numerar los restantes
    function eliminarPuntoCoordenada(pointId) {
        const pt = window.coordPuntosList.find(p => p.id === pointId);
        if (!pt) return;

        if (pt.marker && window.mapaLeaflet) {
            window.mapaLeaflet.removeLayer(pt.marker);
        }

        window.coordPuntosList = window.coordPuntosList.filter(p => p.id !== pointId);
        renderListaPuntosVentana();
    }

    // Limpiar todos los puntos
    function limpiarTodosLosPuntos() {
        if (!window.coordPuntosList || window.coordPuntosList.length === 0) return;
        window.coordPuntosList.forEach(p => {
            if (p.marker && window.mapaLeaflet) {
                window.mapaLeaflet.removeLayer(p.marker);
            }
        });
        window.coordPuntosList = [];
        if (coordInput) coordInput.value = '';
        renderListaPuntosVentana();
    }

    // ── CONTROL DE INICIAR / PARAR CAPTURA DE COORDENADAS ──
    const btnStartCoordCapture = document.getElementById('btn-start-coord-capture');
    const btnStopCoordCapture = document.getElementById('btn-stop-coord-capture');
    const coordStatusBadge = document.getElementById('c3-coord-status');
    const coordStatusText = document.getElementById('c3-coord-status-text');
    const mapaCanvasEl = document.getElementById('mapa-sedes');

    window.capturaCoordenadasActiva = false;

    function activarCapturaCoordenadas() {
        window.capturaCoordenadasActiva = true;
        if (btnStartCoordCapture) btnStartCoordCapture.classList.add('active');
        if (btnStopCoordCapture) btnStopCoordCapture.classList.remove('disabled');
        if (coordStatusBadge) {
            coordStatusBadge.classList.remove('inactive');
            coordStatusBadge.classList.add('active');
        }
        if (coordStatusText) {
            coordStatusText.textContent = '🟢 MODO ACTIVO: Clic en el mapa';
        }
        if (mapaCanvasEl) {
            mapaCanvasEl.classList.add('coord-crosshair-mode');
        }
        const coordCard = document.getElementById('c3-coord-card');
        if (coordCard) coordCard.style.display = 'flex';
        if (window.mostrarToast) {
            window.mostrarToast('Modo captura activo: Haz clic en cualquier parte del mapa para marcar coordenadas', 'info');
        }
    }

    function pararCapturaCoordenadas() {
        window.capturaCoordenadasActiva = false;
        if (btnStartCoordCapture) btnStartCoordCapture.classList.remove('active');
        if (btnStopCoordCapture) btnStopCoordCapture.classList.add('disabled');
        if (coordStatusBadge) {
            coordStatusBadge.classList.remove('active');
            coordStatusBadge.classList.add('inactive');
        }
        if (coordStatusText) {
            coordStatusText.textContent = 'Captura detenida';
        }
        if (mapaCanvasEl) {
            mapaCanvasEl.classList.remove('coord-crosshair-mode');
        }
        if (window.mostrarToast) {
            window.mostrarToast('Captura de coordenadas detenida', 'info');
        }
    }

    if (btnStartCoordCapture) {
        btnStartCoordCapture.addEventListener('click', (e) => {
            e.stopPropagation();
            activarCapturaCoordenadas();
        });
    }

    if (btnStopCoordCapture) {
        btnStopCoordCapture.addEventListener('click', (e) => {
            e.stopPropagation();
            pararCapturaCoordenadas();
        });
    }

    // Escuchar clics en el mapa Leaflet: SOLO registra puntos SI el modo captura está ACTIVO
    if (window.mapaLeaflet) {
        window.mapaLeaflet.on('click', (e) => {
            if (!window.capturaCoordenadasActiva) return; // Si está parado, NO hace nada (cero clics accidentales)

            const lat = e.latlng.lat;
            const lng = e.latlng.lng;
            agregarPuntoCoordenada(lat, lng, false);

            const coordStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            if (coordInput) coordInput.value = coordStr;

            // Auto-copiar coordenada capturada al portapapeles
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(coordStr).then(() => {
                    mostrarFeedbackCopia();
                }).catch(() => {
                    mostrarFeedbackCopia();
                });
            } else {
                mostrarFeedbackCopia();
            }
        });
    }

    // Copiar todas las coordenadas en orden secuencial
    if (btnCopyAllCoords) {
        btnCopyAllCoords.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.coordPuntosList.length === 0) return;

            const textoOrdenado = window.coordPuntosList
                .map((pt, i) => `${i + 1}. ${pt.coordStr}`)
                .join('\n');

            navigator.clipboard.writeText(textoOrdenado).then(() => {
                mostrarFeedbackCopia();
            });
        });
    }

    // Botón limpiar puntos
    if (btnClearCoordsWin) {
        btnClearCoordsWin.addEventListener('click', (e) => {
            e.stopPropagation();
            limpiarTodosLosPuntos();
        });
    }

    // Botón minimizar / expandir ventanita si existiese
    if (btnToggleCoordWin) {
        btnToggleCoordWin.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!coordWindow) return;
            const isMini = coordWindow.classList.toggle('minimized');
            btnToggleCoordWin.innerHTML = isMini
                ? '<i class="fa-solid fa-chevron-up"></i>'
                : '<i class="fa-solid fa-chevron-down"></i>';
        });
    }

    // Ubicar coordenadas ingresadas manualmente en el input
    function ubicarCoordenadasPegadas() {
        if (!coordInput || !coordInput.value.trim()) return;
        const raw = coordInput.value.trim();
        const parts = raw.split(/[,;\s]+/).map(p => parseFloat(p.trim())).filter(n => !isNaN(n));
        if (parts.length >= 2) {
            const lat = parts[0];
            const lng = parts[1];
            if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                agregarPuntoCoordenada(lat, lng, true);
                coordInput.value = '';
            } else {
                if (window.mostrarToast) window.mostrarToast('Rango de coordenadas inválido (-90 a 90, -180 a 180)', 'error');
            }
        } else {
            if (window.mostrarToast) window.mostrarToast('Formato requerido: Latitud, Longitud (ej. -12.0435, -77.0934)', 'error');
        }
    }

    if (btnGotoCoord) {
        btnGotoCoord.addEventListener('click', (e) => {
            e.stopPropagation();
            ubicarCoordenadasPegadas();
        });
    }

    if (coordInput) {
        coordInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                ubicarCoordenadasPegadas();
            }
        });
    }

    // ── RED TÁCTICA C3: CÁMARAS DE VIDEOVIGILANCIA CECOM ──
    const camarasCECOM = [
        { id: 'CAM-01', nombre: 'Av. Faucett / Morales Duárez', lat: -12.0378, lng: -77.0940, estado: 'OPERATIVA 24/7', tipo: 'Domo PTZ 360°' },
        { id: 'CAM-02', nombre: 'Av. 1 de Mayo / Jr. Libertad (Palacio)', lat: -12.0395, lng: -77.0901, estado: 'OPERATIVA 24/7', tipo: 'Fija Alta Resolución' },
        { id: 'CAM-03', nombre: 'Av. López Pazos / Bellavista (Comercio)', lat: -12.0402, lng: -77.0965, estado: 'OPERATIVA 24/7', tipo: 'Domo PTZ 360°' },
        { id: 'CAM-04', nombre: 'Jr. Pacífico / Villa Milagros', lat: -12.0420, lng: -77.0858, estado: 'OPERATIVA 24/7', tipo: 'Fija con LPR (Placas)' },
        { id: 'CAM-05', nombre: 'Morales Duárez / Maestranza (Río Rímac)', lat: -12.0371, lng: -77.0844, estado: 'OPERATIVA 24/7', tipo: 'Visión Nocturna Térmica' },
        { id: 'CAM-06', nombre: 'Jr. 28 de Julio / Av. 1 de Mayo (Sur)', lat: -12.0430, lng: -77.0915, estado: 'OPERATIVA 24/7', tipo: 'Domo PTZ 360°' },
        { id: 'CAM-07', nombre: 'Av. Faucett / Límite Callao-Lima', lat: -12.0455, lng: -77.0982, estado: 'OPERATIVA 24/7', tipo: 'LPR Detección Vehicular' },
        { id: 'CAM-08', nombre: 'Central de Operaciones CECOM', lat: -12.0435, lng: -77.0984, estado: 'OPERATIVA 24/7', tipo: 'Matriz Principal C3' }
    ];

    const camarasLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    camarasCECOM.forEach(cam => {
        const camIcon = L.divIcon({
            className: 'cam-map-icon',
            html: `<div style="background: #0284c7; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 3px 10px rgba(0,0,0,0.4); font-size: 12px; cursor: pointer;"><i class="fa-solid fa-video"></i></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
        });
        const m = L.marker([cam.lat, cam.lng], { icon: camIcon }).addTo(camarasLayerGroup);
        m.bindPopup(`
            <div style="font-family: 'Inter', sans-serif; min-width: 200px; padding: 4px;">
                <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-color); padding-bottom: 6px; margin-bottom: 6px;">
                    <strong style="color: #0284c7; font-size: 13px;"><i class="fa-solid fa-video"></i> ${cam.id}</strong>
                    <span style="background: #10b98120; color: #10b981; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">ONLINE</span>
                </div>
                <p style="margin: 0 0 6px 0; font-size: 11.5px; font-weight: 600; color: var(--text-primary);">${cam.nombre}</p>
                <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">
                    <div>• <strong>Tecnología:</strong> ${cam.tipo}</div>
                    <div>• <strong>Estado:</strong> ${cam.estado}</div>
                </div>
                <button type="button" class="btn-open-streetview" data-lat="${cam.lat}" data-lng="${cam.lng}" data-sede="${cam.id} - ${cam.nombre}" style="width: 100%; padding: 5px 8px; background: #0284c7; color: white; border: none; border-radius: 5px; font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
                    <i class="fa-solid fa-street-view"></i> Vista de Calle 360°
                </button>
            </div>
        `);
    });

    // ── RED TÁCTICA C3: PUESTOS DE AUXILIO RÁPIDO (PAR) ──
    const parPuestos = [
        { id: 'PAR-01', nombre: 'PAR 01 — Óvalo Faucett / Morales Duárez', lat: -12.0385, lng: -77.0945, personal: '2 Efectivos Serenazgo + 1 PNP' },
        { id: 'PAR-02', nombre: 'PAR 02 — Parque López Pazos', lat: -12.0408, lng: -77.0955, personal: '2 Efectivos Serenazgo' },
        { id: 'PAR-03', nombre: 'PAR 03 — Sector 1 Plaza Grau', lat: -12.0410, lng: -77.0890, personal: '2 Efectivos Serenazgo' },
        { id: 'PAR-04', nombre: 'PAR 04 — Villa Señor de los Milagros', lat: -12.0438, lng: -77.0850, personal: '2 Efectivos Serenazgo + 1 PNP' }
    ];

    const parLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    parPuestos.forEach(par => {
        const parIcon = L.divIcon({
            className: 'par-map-icon',
            html: `<div style="background: #dc2626; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 3px 10px rgba(0,0,0,0.4); font-size: 12px; cursor: pointer;"><i class="fa-solid fa-shield-virus"></i></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
        });
        const m = L.marker([par.lat, par.lng], { icon: parIcon }).addTo(parLayerGroup);
        m.bindPopup(`
            <div style="font-family: 'Inter', sans-serif; min-width: 200px; padding: 4px;">
                <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-color); padding-bottom: 6px; margin-bottom: 6px;">
                    <strong style="color: #dc2626; font-size: 13px;"><i class="fa-solid fa-shield-virus"></i> ${par.id}</strong>
                    <span style="background: #dc262620; color: #dc2626; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">ACTIVO 24/7</span>
                </div>
                <p style="margin: 0 0 6px 0; font-size: 11.5px; font-weight: 600; color: var(--text-primary);">${par.nombre}</p>
                <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">
                    <div>• <strong>Dotación:</strong> ${par.personal}</div>
                    <div>• <strong>Radiofrecuencia:</strong> Canal C3 Serenazgo</div>
                </div>
                <button type="button" class="btn-open-streetview" data-lat="${par.lat}" data-lng="${par.lng}" data-sede="${par.nombre}" style="width: 100%; padding: 5px 8px; background: #dc2626; color: white; border: none; border-radius: 5px; font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
                    <i class="fa-solid fa-street-view"></i> Vista de Calle 360°
                </button>
            </div>
        `);
    });

    // ── RED TÁCTICA C3: RUTAS DE PATRULLAJE SERENAZGO ──
    const ruta1 = [[-12.0370, -77.0844], [-12.0380, -77.0910], [-12.0385, -77.0936], [-12.0400, -77.0930], [-12.0427, -77.0916]];
    const ruta2 = [[-12.0395, -77.0991], [-12.0420, -77.0988], [-12.0445, -77.0986], [-12.0435, -77.0932], [-12.0416, -77.0924]];
    const ruta3 = [[-12.0414, -77.0888], [-12.0392, -77.0836], [-12.0420, -77.0829], [-12.0450, -77.0827], [-12.0440, -77.0857]];

    const patrullajeLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    L.polyline(ruta1, { color: '#3b82f6', weight: 3.5, dashArray: '6, 8', opacity: 0.85 }).bindTooltip('Patrulla Móvil 01 — Cuadrante Ribereño').addTo(patrullajeLayerGroup);
    L.polyline(ruta2, { color: '#8b5cf6', weight: 3.5, dashArray: '6, 8', opacity: 0.85 }).bindTooltip('Patrulla Móvil 02 — Eje Faucett / Central').addTo(patrullajeLayerGroup);
    L.polyline(ruta3, { color: '#10b981', weight: 3.5, dashArray: '6, 8', opacity: 0.85 }).bindTooltip('Patrulla Móvil 03 — Cuadrante Villa Reynoso').addTo(patrullajeLayerGroup);

    // ══════════════════════════════════════════════════════════════════
    // 1. GPS EN TIEMPO REAL DE PATRULLEROS Y COMPACTADORAS (FLOTA C3)
    // ══════════════════════════════════════════════════════════════════
    const flotaVehiculos = [
        {
            id: 'PAT-01',
            nombre: 'Móvil Serenazgo PAT-01',
            tipo: 'patrulla',
            modelo: 'Nissan Frontier 4x4',
            placa: 'EUG-412',
            conductor: 'Of. Huamán R. / Sup. C3',
            cuadrante: 'Sector 1 — Morales Duárez / Ribereño',
            velocidad: 32,
            combustible: '88%',
            ruta: [
                [-12.037086, -77.084387],
                [-12.037600, -77.087500],
                [-12.038100, -77.091000],
                [-12.038500, -77.093600],
                [-12.040000, -77.093000],
                [-12.042300, -77.091900],
                [-12.039500, -77.090100],
                [-12.037086, -77.084387]
            ],
            idx: 0
        },
        {
            id: 'PAT-02',
            nombre: 'Móvil Serenazgo PAT-02',
            tipo: 'patrulla',
            modelo: 'Toyota Hilux 4x4',
            placa: 'EUG-589',
            conductor: 'Of. Mendoza C. / Operador C3',
            cuadrante: 'Sector 2 — Av. Elmer Faucett / Central',
            velocidad: 28,
            combustible: '92%',
            ruta: [
                [-12.039457, -77.099165],
                [-12.041529, -77.098934],
                [-12.043512, -77.098388],
                [-12.045257, -77.098610],
                [-12.044298, -77.094801],
                [-12.042733, -77.091668],
                [-12.040580, -77.092851],
                [-12.039457, -77.099165]
            ],
            idx: 2
        },
        {
            id: 'PAT-03',
            nombre: 'Móvil Serenazgo PAT-03',
            tipo: 'patrulla',
            modelo: 'Toyota Hilux 4x4',
            placa: 'EUG-720',
            conductor: 'Of. Quispe T. / Auxiliar C3',
            cuadrante: 'Sector 2 — Eje Comercial López Pazos',
            velocidad: 34,
            combustible: '76%',
            ruta: [
                [-12.040163, -77.096595],
                [-12.042000, -77.095500],
                [-12.043846, -77.093902],
                [-12.042700, -77.091800],
                [-12.040500, -77.093000],
                [-12.040163, -77.096595]
            ],
            idx: 1
        },
        {
            id: 'PAT-04',
            nombre: 'Móvil Serenazgo PAT-04 (Rápido)',
            tipo: 'patrulla',
            modelo: 'Moto Torito / Trimóvil C3',
            placa: 'MC-104',
            conductor: 'Of. Ramos V.',
            cuadrante: 'Sector 3 — Villa Señor de los Milagros',
            velocidad: 22,
            combustible: '84%',
            ruta: [
                [-12.042009, -77.085862],
                [-12.043468, -77.085724],
                [-12.045191, -77.084740],
                [-12.044457, -77.082744],
                [-12.041531, -77.083035],
                [-12.042009, -77.085862]
            ],
            idx: 0
        },
        {
            id: 'REC-01',
            nombre: 'Camión Compactador REC-01',
            tipo: 'compactadora',
            modelo: 'Volvo VM 280 (15 m³)',
            placa: 'EGA-891',
            conductor: 'Sr. Flores P. / Cuadrilla 1',
            cuadrante: 'Servicios Públicos — Sector 1 y 2',
            velocidad: 18,
            combustible: '65%',
            ruta: [
                [-12.037086, -77.084387],
                [-12.038439, -77.093575],
                [-12.040573, -77.092856],
                [-12.042741, -77.091644],
                [-12.044444, -77.095198],
                [-12.039467, -77.090185],
                [-12.037086, -77.084387]
            ],
            idx: 3
        },
        {
            id: 'REC-02',
            nombre: 'Camión Compactador REC-02',
            tipo: 'compactadora',
            modelo: 'Mercedes-Benz Atego (12 m³)',
            placa: 'EGA-934',
            conductor: 'Sr. Paredes L. / Cuadrilla 2',
            cuadrante: 'Servicios Públicos — Sector 3 Villa',
            velocidad: 16,
            combustible: '72%',
            ruta: [
                [-12.041393, -77.088889],
                [-12.040088, -77.086538],
                [-12.039222, -77.083877],
                [-12.042003, -77.082980],
                [-12.045077, -77.083275],
                [-12.043735, -77.085695],
                [-12.041393, -77.088889]
            ],
            idx: 1
        }
    ];

    const flotaLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    const flotaMarkers = {};

    flotaVehiculos.forEach(v => {
        const startPt = v.ruta[v.idx % v.ruta.length];
        const isPatrulla = v.tipo === 'patrulla';
        const iconClass = isPatrulla ? 'patrulla-animated-icon' : 'compactadora-animated-icon';
        const faIcon = isPatrulla ? 'fa-shield-halved' : 'fa-truck';

        const customDivIcon = L.divIcon({
            className: 'flota-c3-divicon',
            html: `<div class="${iconClass}" title="${v.nombre}"><i class="fa-solid ${faIcon}"></i></div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -16]
        });

        const m = L.marker(startPt, { icon: customDivIcon }).addTo(flotaLayerGroup);
        m.bindPopup(`
            <div style="font-family: 'Inter', system-ui, sans-serif; min-width: 210px; padding: 4px;">
                <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-color); padding-bottom: 6px; margin-bottom: 6px;">
                    <strong style="color: ${isPatrulla ? '#2563eb' : '#059669'}; font-size: 13px;">
                        <i class="fa-solid ${faIcon}"></i> ${v.id}
                    </strong>
                    <span style="background: #10b98120; color: #10b981; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">GPS ONLINE</span>
                </div>
                <div style="font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px;">${v.nombre}</div>
                <div style="font-size: 11px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 8px;">
                    <div>• <strong>Placa:</strong> ${v.placa} (${v.modelo})</div>
                    <div>• <strong>Chofer:</strong> ${v.conductor}</div>
                    <div>• <strong>Cuadrante:</strong> ${v.cuadrante}</div>
                    <div>• <strong>Velocidad Actual:</strong> <span style="color: #2563eb; font-weight: 700;">${v.velocidad} km/h</span></div>
                    <div>• <strong>Combustible:</strong> ${v.combustible}</div>
                </div>
                <button type="button" class="btn-open-streetview" data-lat="${startPt[0]}" data-lng="${startPt[1]}" data-sede="${v.id} - ${v.nombre}" style="width: 100%; padding: 5px 8px; background: ${isPatrulla ? '#2563eb' : '#059669'}; color: white; border: none; border-radius: 5px; font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
                    <i class="fa-solid fa-street-view"></i> Vista 360° en Posición GPS
                </button>
            </div>
        `);
        flotaMarkers[v.id] = { marker: m, data: v, currentPos: startPt };
    });

    // Loop de Telemetría GPS en Tiempo Real (Simulación Dinámica a 2.5s)
    setInterval(() => {
        flotaVehiculos.forEach(v => {
            v.idx = (v.idx + 1) % v.ruta.length;
            const nextPt = v.ruta[v.idx];
            // Variación aleatoria de velocidad realista
            v.velocidad = Math.round(18 + Math.random() * 18);
            if (flotaMarkers[v.id]) {
                flotaMarkers[v.id].marker.setLatLng(nextPt);
                flotaMarkers[v.id].currentPos = nextPt;
            }
        });
    }, 2800);

    // ══════════════════════════════════════════════════════════════════
    // 2. GEOCERCAS DE SEGURIDAD (ZONAS ESCOLAR, COMERCIAL, BANCARIA)
    // ══════════════════════════════════════════════════════════════════
    const geocercasDefinidas = [
        {
            id: 'GEO-01',
            nombre: 'Geocerca Escolar (Seguridad Estudiantil)',
            tipo: 'escolar',
            color: '#8b5cf6',
            coordenadas: [
                [-12.0400, -77.0915],
                [-12.0405, -77.0895],
                [-12.0425, -77.0905],
                [-12.0420, -77.0925]
            ]
        },
        {
            id: 'GEO-02',
            nombre: 'Geocerca Comercial (Mercado & López Pazos)',
            tipo: 'comercial',
            color: '#f59e0b',
            coordenadas: [
                [-12.0398, -77.0975],
                [-12.0400, -77.0950],
                [-12.0422, -77.0955],
                [-12.0420, -77.0980]
            ]
        },
        {
            id: 'GEO-03',
            nombre: 'Geocerca Bancaria / Cívica (Palacio Central)',
            tipo: 'bancaria',
            color: '#06b6d4',
            coordenadas: [
                [-12.0388, -77.0912],
                [-12.0390, -77.0888],
                [-12.0405, -77.0890],
                [-12.0402, -77.0915]
            ]
        }
    ];

    const geocercasLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    geocercasDefinidas.forEach(geo => {
        L.polygon(geo.coordenadas, {
            color: geo.color,
            fillColor: geo.color,
            fillOpacity: 0.16,
            weight: 2.2,
            dashArray: '5, 5'
        }).bindTooltip(`🛡️ ${geo.nombre}`).addTo(geocercasLayerGroup);
    });

    // Algoritmo de Verificación de Punto en Polígono (Ray-Casting)
    function puntoEnPoligono(lat, lng, polCoords) {
        let dentro = false;
        for (let i = 0, j = polCoords.length - 1; i < polCoords.length; j = i++) {
            const xi = polCoords[i][0], yi = polCoords[i][1];
            const xj = polCoords[j][0], yj = polCoords[j][1];
            const intersecta = ((yi > lng) !== (yj > lng)) &&
                (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
            if (intersecta) dentro = !dentro;
        }
        return dentro;
    }

    // Web Audio sintetizador desactivado en modo producción para no generar ruidos falsos
    function reproducirAlertaSonoraGeocerca() {
        // Silencioso - no genera falsas alarmas
    }
    window.reproducirAlertaSonoraGeocerca = reproducirAlertaSonoraGeocerca;

    function verificarGeocercaParaVehiculo(vehiculo, pos) {
        // Desactivado: no emitir alertas de geocerca simuladas en pantalla
    }

    // ══════════════════════════════════════════════════════════════════
    // 5. BOTONES DE CONTROL DE CAPAS TÁCTICAS
    // ══════════════════════════════════════════════════════════════════
    const btnToggleFlota = document.getElementById('btn-toggle-flota');
    if (btnToggleFlota) {
        btnToggleFlota.addEventListener('click', () => {
            if (window.mapaLeaflet.hasLayer(flotaLayerGroup)) {
                window.mapaLeaflet.removeLayer(flotaLayerGroup);
                btnToggleFlota.classList.remove('active');
            } else {
                flotaLayerGroup.addTo(window.mapaLeaflet);
                btnToggleFlota.classList.add('active');
            }
        });
    }

    const btnToggleGeocercas = document.getElementById('btn-toggle-geocercas');
    if (btnToggleGeocercas) {
        btnToggleGeocercas.addEventListener('click', () => {
            if (window.mapaLeaflet.hasLayer(geocercasLayerGroup)) {
                window.mapaLeaflet.removeLayer(geocercasLayerGroup);
                btnToggleGeocercas.classList.remove('active');
            } else {
                geocercasLayerGroup.addTo(window.mapaLeaflet);
                btnToggleGeocercas.classList.add('active');
            }
        });
    }

    const btnToggleCamaras = document.getElementById('btn-toggle-camaras');
    if (btnToggleCamaras) {
        btnToggleCamaras.addEventListener('click', () => {
            if (window.mapaLeaflet.hasLayer(camarasLayerGroup)) {
                window.mapaLeaflet.removeLayer(camarasLayerGroup);
                btnToggleCamaras.classList.remove('active');
            } else {
                camarasLayerGroup.addTo(window.mapaLeaflet);
                btnToggleCamaras.classList.add('active');
            }
        });
    }

    const btnTogglePar = document.getElementById('btn-toggle-par');
    if (btnTogglePar) {
        btnTogglePar.addEventListener('click', () => {
            if (window.mapaLeaflet.hasLayer(parLayerGroup)) {
                window.mapaLeaflet.removeLayer(parLayerGroup);
                btnTogglePar.classList.remove('active');
            } else {
                parLayerGroup.addTo(window.mapaLeaflet);
                btnTogglePar.classList.add('active');
            }
        });
    }

    const btnTogglePatrullaje = document.getElementById('btn-toggle-patrullaje');
    if (btnTogglePatrullaje) {
        btnTogglePatrullaje.addEventListener('click', () => {
            if (window.mapaLeaflet.hasLayer(patrullajeLayerGroup)) {
                window.mapaLeaflet.removeLayer(patrullajeLayerGroup);
                btnTogglePatrullaje.classList.remove('active');
            } else {
                patrullajeLayerGroup.addTo(window.mapaLeaflet);
                btnTogglePatrullaje.classList.add('active');
            }
        });
    }

    const btnOpenStreetViewDirect = document.getElementById('btn-open-streetview-direct');
    if (btnOpenStreetViewDirect) {
        btnOpenStreetViewDirect.addEventListener('click', (e) => {
            e.stopPropagation();
            window.abrirStreetViewGlobal(-12.039467, -77.090185, 'PALACIO MUNICIPAL');
        });
    }

    // ── BOTONES DE SALTO RÁPIDO "FLYTO SEDE" ──
    document.querySelectorAll('.btn-flyto').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const sedeKey = btn.getAttribute('data-sede');
            if (sedeKey && sedesGeografia[sedeKey]) {
                const target = sedesGeografia[sedeKey];
                window.mapaLeaflet.flyTo([target.lat, target.lng], 18, { duration: 1.4 });
                if (window.mapMarkers && window.mapMarkers[sedeKey]) {
                    setTimeout(() => {
                        window.mapMarkers[sedeKey].openPopup();
                    }, 1450);
                }
            }
        });
    });

    // ══════════════════════════════════════════════════════════════════
    // 6. ENLACE DIRECTO STREET VIEW 360° GOOGLE MAPS & DRAWER COORDENADAS
    // ══════════════════════════════════════════════════════════════════
    const coordCardEl = document.getElementById('c3-coord-card');
    const btnToggleCoordDrawer = document.getElementById('btn-toggle-coord-drawer');
    const btnCloseCoordCard = document.getElementById('btn-close-coord-card');

    if (btnToggleCoordDrawer && coordCardEl) {
        btnToggleCoordDrawer.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = coordCardEl.style.display === 'none';
            coordCardEl.style.display = isHidden ? 'flex' : 'none';
        });
    }

    if (btnCloseCoordCard && coordCardEl) {
        btnCloseCoordCard.addEventListener('click', (e) => {
            e.stopPropagation();
            coordCardEl.style.display = 'none';
        });
    }

    // ══════════════════════════════════════════════════════════════════
    // 7. VINCULACIÓN DIRECTA DE CLICS EN POPUPS DE LEAFLET
    // ══════════════════════════════════════════════════════════════════
    window.mapaLeaflet.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        if (popupEl) {
            popupEl.querySelectorAll('.btn-open-streetview').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const lat = btn.getAttribute('data-lat');
                    const lng = btn.getAttribute('data-lng');
                    const sede = btn.getAttribute('data-sede');
                    if (lat && lng) {
                        window.abrirStreetViewGlobal(lat, lng, sede);
                    }
                });
            });
        }
    });

    // Auto-ajuste de tamaño de mapa ante cualquier resize
    if (window.ResizeObserver) {
        const mapContainerEl = document.getElementById('mapa-sedes');
        if (mapContainerEl) {
            const mapResizeObs = new ResizeObserver(() => {
                if (window.mapaLeaflet) {
                    window.mapaLeaflet.invalidateSize();
                }
            });
            mapResizeObs.observe(mapContainerEl);
        }
    }

    // Inicializar estado de la ventanita
    renderListaPuntosVentana();
});

window.actualizarMapa = function(personasFiltradas, nombreFiltro = "Todo el Personal") {
    const conteoSedes = {};
    const areaPorSede = {};

    personasFiltradas.forEach(p => {
        const sede = window.normalizarSedeMapa 
            ? window.normalizarSedeMapa(p['SEDE'] || p['Sede'] || p['SEDE MUNICIPAL'] || '')
            : (p['SEDE'] || 'PALACIO MUNICIPAL').toString().trim().toUpperCase();
        
        conteoSedes[sede] = (conteoSedes[sede] || 0) + 1;
        
        if(!areaPorSede[sede]) areaPorSede[sede] = {};
        const area = (p['AREA'] || p['ÁREA'] || p['ÁREA / CENTRO DE COSTO'] || 'Sin Área').toString().trim();
        areaPorSede[sede][area] = (areaPorSede[sede][area] || 0) + 1;
    });

    // Actualizar contadores numéricos en las insignias del panel exterior de efectivos
    try {
        const masterList = window.masterDataPersonal || window.dataGlobalPersonal || window.personas || personasFiltradas || [];
        const bTodos = document.getElementById('badge-count-todos');
        const bSeguridad = document.getElementById('badge-count-seguridad');
        const bLimpieza = document.getElementById('badge-count-limpieza');
        const bAdmin = document.getElementById('badge-count-admin');

        if (bTodos || bSeguridad || bLimpieza || bAdmin) {
            let cTodos = masterList.length;
            let cSeguridad = 0;
            let cLimpieza = 0;
            let cAdmin = 0;

            masterList.forEach(p => {
                const text = (((p['AREA'] || p['ÁREA'] || '') + ' ' + (p['CARGO'] || ''))).toUpperCase();
                if (text.includes('SEGURIDAD')) cSeguridad++;
                else if (text.includes('LIMPIEZA')) cLimpieza++;
                else cAdmin++;
            });

            if (bTodos) bTodos.textContent = cTodos.toLocaleString();
            if (bSeguridad) bSeguridad.textContent = cSeguridad.toLocaleString();
            if (bLimpieza) bLimpieza.textContent = cLimpieza.toLocaleString();
            if (bAdmin) bAdmin.textContent = cAdmin.toLocaleString();
        }
    } catch (errBadge) {
        console.warn('Error al actualizar badges de mapa:', errBadge);
    }

    if(!window.sedesGeografia) return;

    Object.keys(window.sedesGeografia).forEach(sedeNombre => {
        const totalGente = conteoSedes[sedeNombre] || 0; 
        const info = window.sedesGeografia[sedeNombre];
        
        let miniGraficoHTML = '';
        if (totalGente > 0 && areaPorSede[sedeNombre]) {
            const areas = Object.keys(areaPorSede[sedeNombre]).sort((a,b) => areaPorSede[sedeNombre][b] - areaPorSede[sedeNombre][a]).slice(0, 3);
            
            areas.forEach(a => {
                const count = areaPorSede[sedeNombre][a];
                const percent = Math.min(100, Math.round((count / totalGente) * 100));
                miniGraficoHTML += `
                <div class="popup-bar-container">
                    <div class="popup-bar-label" title="${a}">${a}</div>
                    <div class="popup-bar-wrapper"><div class="popup-bar-fill" style="width: ${percent}%;"></div></div>
                    <div class="popup-bar-value">${count}</div>
                </div>`;
            });
        }

        if(window.mapMarkers && window.mapMarkers[sedeNombre]) {
            window.mapMarkers[sedeNombre].setPopupContent(generarPopupSedeHTML(sedeNombre, info, totalGente, miniGraficoHTML, nombreFiltro));
        }

        if(window.coverageCircles && window.coverageCircles[sedeNombre]) {
            if (totalGente === 0) {
                window.coverageCircles[sedeNombre].setRadius(20);
                window.coverageCircles[sedeNombre].setStyle({ opacity: 0.2, fillOpacity: 0.05 });
            } else {
                const nuevoRadio = 100 + (totalGente * 3);
                window.coverageCircles[sedeNombre].setRadius(nuevoRadio > 400 ? 400 : nuevoRadio);
                window.coverageCircles[sedeNombre].setStyle({ opacity: 1, fillOpacity: 0.2 });
            }
        }
    });
};

window.addEventListener('resize', () => {
    if (window.mapaLeaflet && document.body.classList.contains('view-mapa-active')) {
        window.mapaLeaflet.invalidateSize();
    }
});
