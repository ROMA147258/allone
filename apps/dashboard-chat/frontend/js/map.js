// --- SIG AMBIENTAL / MAPA GEOESPACIAL DE CARMEN DE LA LEGUA REYNOSO ---
// Georreferenciación Exacta de Calles, Mercados, Sectores Oficiales 1, 2 y 3, y Trazado de Puntos Finos

// Diccionario Calibrado de Vías y Cuadras Urbanas en Carmen de la Legua Reynoso
window.GEO_DICCIONARIO_CARMEN = {
    "faucett": { lat: -12.0410, lng: -77.0905 },
    "elmer faucett": { lat: -12.0410, lng: -77.0905 },
    "1 de mayo": { lat: -12.0418, lng: -77.0864 },
    "primero de mayo": { lat: -12.0418, lng: -77.0864 },
    "mayo": { lat: -12.0418, lng: -77.0864 },
    "lopez pazos": { lat: -12.0438, lng: -77.0842 },
    "lópez pazos": { lat: -12.0438, lng: -77.0842 },
    "jose lopez pazos": { lat: -12.0438, lng: -77.0842 },
    "josé lópez pazos": { lat: -12.0438, lng: -77.0842 },
    "santos chocano": { lat: -12.0428, lng: -77.0878 },
    "chocano": { lat: -12.0428, lng: -77.0878 },
    "jose santos chocano": { lat: -12.0428, lng: -77.0878 },
    "josé santos chocanos": { lat: -12.0428, lng: -77.0878 },
    "29 de setiembre": { lat: -12.0415, lng: -77.0852 },
    "setiembre": { lat: -12.0415, lng: -77.0852 },
    "san juan": { lat: -12.0402, lng: -77.0875 },
    "republica de panama": { lat: -12.0448, lng: -77.0852 },
    "república de panamá": { lat: -12.0448, lng: -77.0852 },
    "panama": { lat: -12.0448, lng: -77.0852 },
    "pilar lara": { lat: -12.0425, lng: -77.0838 },
    "san martin": { lat: -12.0432, lng: -77.0865 },
    "san martín": { lat: -12.0432, lng: -77.0865 },
    "morales duarez": { lat: -12.0370, lng: -77.0865 },
    "morales duárez": { lat: -12.0370, lng: -77.0865 },
    "duarez": { lat: -12.0370, lng: -77.0865 },
    "bellavista": { lat: -12.0452, lng: -77.0838 },
    "independencia": { lat: -12.0425, lng: -77.0845 },
    "carrion": { lat: -12.0418, lng: -77.0862 },
    "carrión": { lat: -12.0418, lng: -77.0862 },
    "alcides carrion": { lat: -12.0418, lng: -77.0862 },
    "grau": { lat: -12.0418, lng: -77.0858 },
    "miguel grau": { lat: -12.0418, lng: -77.0858 },
    "plaza": { lat: -12.0418, lng: -77.0858 },
    "parque": { lat: -12.0418, lng: -77.0858 },
    "reynoso": { lat: -12.0440, lng: -77.0848 },
    "ecoparque": { lat: -12.0390, lng: -77.0875 },
    "yachay": { lat: -12.0390, lng: -77.0875 },
    "vivero": { lat: -12.0445, lng: -77.0845 }
};

// Georreferenciación inteligente y precisa
window.georreferenciarDireccion = function(direccion, id = 1) {
    const d = (direccion || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    let baseCoords = { lat: -12.0418, lng: -77.0858 };
    let matchedKey = null;

    for (const [key, coords] of Object.entries(window.GEO_DICCIONARIO_CARMEN)) {
        const normKey = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (d.includes(normKey)) {
            baseCoords = coords;
            matchedKey = key;
            break;
        }
    }

    const numMatch = d.match(/\d+/);
    const num = numMatch ? parseInt(numMatch[0]) : (id * 43);

    let progressionLat = 0;
    let progressionLng = 0;

    if (matchedKey && (matchedKey.includes('mayo') || matchedKey.includes('faucett'))) {
        progressionLat = ((Math.min(1500, Math.max(100, num)) - 500) / 1000) * 0.0035;
    } else if (matchedKey && (matchedKey.includes('pazos') || matchedKey.includes('chocano') || matchedKey.includes('setiembre'))) {
        progressionLng = ((Math.min(1500, Math.max(100, num)) - 500) / 1000) * 0.0025;
    }

    const jitterLat = ((num % 17) - 8) * 0.00012;
    const jitterLng = (((num * 3) % 17) - 8) * 0.00012;

    return {
        lat: parseFloat((baseCoords.lat - progressionLat + jitterLat).toFixed(6)),
        lng: parseFloat((baseCoords.lng + progressionLng + jitterLng).toFixed(6))
    };
};

// ─── ESTADO GLOBAL DEL MODO FIJAR COORDENADAS Y LISTA DE COPIADO ───
window.drawingState = {
    active: false,
    points: [], // Array de objetos: [{ id, lat, lng, marker }]
    polyline: null,
    startMarker: null,
    closedPolygon: null,
    lastDrawnPolygonCoords: []
};

document.addEventListener('DOMContentLoaded', () => {
    const mapContainer = document.getElementById('mapa-solicitudes');
    if (!mapContainer) return;

    // Capa 1: Modo Día (Topográfico / Luminoso - 100% Libre sin API Key)
    const layerModoDia = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19
    });

    // Capa 2: Modo Calle (OpenStreetMap Vías Oficiales - 100% Libre sin API Key)
    const layerModoCalle = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
    });
    
    // Capa 3: Modo Satélite (Esri World Imagery HD Satelital - Nítido, 100% Libre, Sin marcas de agua)
    const layerSatelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19
    });

    // Capa 4: Modo Noche (Esri Dark Canvas - 100% Libre sin API Key)
    const layerOscuro = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19
    });

    window.mapaLeaflet = L.map('mapa-solicitudes', {
        center: [-12.0418, -77.0858],
        zoom: 16,
        zoomControl: false,
        attributionControl: false, // Elimina avisos de API Key y marcas molestas
        zoomAnimation: true,
        zoomAnimationThreshold: 8,
        fadeAnimation: true,
        markerZoomAnimation: true,
        layers: [layerModoDia]
    });

    // Función para adaptar dinámicamente el tamaño de los puntos según el nivel de zoom
    function actualizarClasesZoom() {
        if (!window.mapaLeaflet) return;
        const zoom = window.mapaLeaflet.getZoom();
        const mapEl = document.getElementById('mapa-solicitudes');
        if (!mapEl) return;

        mapEl.classList.remove('zoom-very-far', 'zoom-far', 'zoom-medium', 'zoom-close');

        if (zoom <= 13) {
            mapEl.classList.add('zoom-very-far');
        } else if (zoom <= 14) {
            mapEl.classList.add('zoom-far');
        } else if (zoom <= 15) {
            mapEl.classList.add('zoom-medium');
        } else {
            mapEl.classList.add('zoom-close');
        }
    }

    window.mapaLeaflet.on('zoom zoomend moveend', actualizarClasesZoom);
    actualizarClasesZoom();

    // Grupos de capas diferenciados por grupo de puntos
    window.incidentsLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.mercadosLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.areasVerdesLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.puntosLimpiosLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.puntosCriticosLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.basesOperativasLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.saludLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.officialSectorsLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.customDrawLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);
    window.activeRouteLayerGroup = L.layerGroup().addTo(window.mapaLeaflet);

    // 1. Control de Capas y Modos (Superior en el stack derecho)
    L.control.layers({
        "☀️ Modo Día": layerModoDia,
        "🛣️ Modo Calle": layerModoCalle,
        "🛰️ Modo Satélite": layerSatelite,
        "🌙 Modo Noche": layerOscuro
    }, {
        "📌 Solicitudes Vecinales": window.incidentsLayerGroup,
        "♻️ Puntos Limpios / Reciclaje": window.puntosLimpiosLayerGroup,
        "⚠️ Puntos Críticos de Arrojo": window.puntosCriticosLayerGroup,
        "🏛️ Sedes & Bases Operativas": window.basesOperativasLayerGroup,
        "🏪 Mercados de Abasto": window.mercadosLayerGroup,
        "🌳 Ecoparque & Áreas Verdes": window.areasVerdesLayerGroup,
        "🏥 Salud & Deportes": window.saludLayerGroup,
        "📐 Sectores (1, 2, 3)": window.officialSectorsLayerGroup,
        "🛣️ Ruta en Mapa": window.activeRouteLayerGroup
    }, { position: 'bottomright', collapsed: true }).addTo(window.mapaLeaflet);

    // 2. Control de Botón Centrar Distrito (Intermedio en el stack derecho)
    const CenterControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function(map) {
            const btn = L.DomUtil.create('button', 'btn-floating-map-action');
            btn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>';
            btn.title = 'Centrar Carmen de la Legua';
            L.DomEvent.disableClickPropagation(btn);
            btn.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                map.flyTo([-12.0418, -77.0858], 16, { animate: true, duration: 1 });
            };
            return btn;
        }
    });
    new CenterControl().addTo(window.mapaLeaflet);

    // Control de Botón Ir a Sede de Limpieza Pública (Origen Fijo)
    const SedeControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function(map) {
            const btn = L.DomUtil.create('button', 'btn-floating-map-action btn-floating-sede');
            btn.innerHTML = '<i class="fa-solid fa-building-shield" style="color:#10b981;"></i>';
            btn.title = 'Enfocar Sede Central de Limpieza Pública';
            L.DomEvent.disableClickPropagation(btn);
            btn.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                map.flyTo([-12.037059, -77.084233], 18, { animate: true, duration: 1 });
                if (window.sedeLimpiezaMarker) {
                    setTimeout(() => window.sedeLimpiezaMarker.openPopup(), 1000);
                }
            };
            return btn;
        }
    });
    new SedeControl().addTo(window.mapaLeaflet);

    // 3. Control de Zoom (+ y -) (Base en el stack derecho)
    L.control.zoom({
        position: 'bottomright',
        zoomInTitle: 'Acercar (+)',
        zoomOutTitle: 'Alejar (-)'
    }).addTo(window.mapaLeaflet);

    // 4. Garantizar icono visible en el botón de capas
    setTimeout(() => {
        const toggleBtn = document.querySelector('.leaflet-control-layers-toggle');
        if (toggleBtn) {
            toggleBtn.innerHTML = '<i class="fa-solid fa-map-location-dot" style="font-size:16px;"></i>';
            toggleBtn.title = 'Capas del Mapa y Sectores Distritales';
        }
    }, 100);

    // Dibujar Puntos de Interés Fijos por Grupo
    dibujarPuntosReferencia();

    // Dibujar Sectores Oficiales 1, 2 y 3 con sombreado adaptado
    dibujarSectoresOficiales();

    // Actualizar coordenadas en vivo en la barra inferior
    const liveCoordsText = document.getElementById('coords-live-text');
    window.mapaLeaflet.on('mousemove', function(e) {
        if (liveCoordsText) {
            liveCoordsText.innerText = `Lat: ${e.latlng.lat.toFixed(5)} | Lng: ${e.latlng.lng.toFixed(5)}`;
        }
    });

    // Control de visibilidad según nivel de zoom (Desaparecen al alejar, reaparecen al acercar)
    function actualizarVisibilidadZoom() {
        const currentZoom = Math.round(window.mapaLeaflet.getZoom());
        const mapEl = document.getElementById('mapa-solicitudes');
        if (!mapEl) return;

        if (currentZoom < 15) {
            mapEl.classList.add('map-zoomed-out');
        } else {
            mapEl.classList.remove('map-zoomed-out');
        }
    }

    window.mapaLeaflet.on('zoom zoomend', actualizarVisibilidadZoom);
    actualizarVisibilidadZoom();

    // Renderizar incidentes si ya existen
    if (window.dataGlobalSolicitudes && window.dataGlobalSolicitudes.length > 0) {
        window.actualizarMapa(window.dataGlobalSolicitudes);
    }

    // Botón Flotante Centrar Distrito (Arriba del Zoom + y -)
    const btnCentrar = document.getElementById('btn-floating-centrar');
    if (btnCentrar) {
        L.DomEvent.disableClickPropagation(btnCentrar);
        btnCentrar.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (window.mapaLeaflet) {
                window.mapaLeaflet.flyTo([-12.0418, -77.0858], 16, { animate: true, duration: 1 });
            }
        });
    }

    // ─── BOTÓN MODO FIJAR COORDENADAS ───
    const btnToggleCapture = document.getElementById('btn-toggle-capture-mode');
    if (btnToggleCapture) {
        btnToggleCapture.addEventListener('click', () => {
            if (window.drawingState.active) {
                window.desactivarModoTrazado();
            } else {
                window.activarModoTrazado();
            }
        });
    }

    // Botón para alternar visibilidad del Widget Lateral de Coordenadas
    const drawer = document.getElementById('coords-sidebar-drawer');
    document.getElementById('btn-toggle-coords-drawer')?.addEventListener('click', () => {
        if (drawer) drawer.classList.toggle('show');
    });

    document.getElementById('btn-close-coords-drawer')?.addEventListener('click', () => {
        if (drawer) drawer.classList.remove('show');
    });

    // ─── ACCIONES DEL WIDGET COMPACTO DE COORDENADAS ───
    // 1. Copiar Todas las Coordenadas
    document.getElementById('btn-copy-all-coords')?.addEventListener('click', function() {
        const points = window.drawingState.points;
        if (points.length === 0) return;

        const texto = points.map(p => `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`).join('\n');
        navigator.clipboard.writeText(texto).then(() => {
            const originalHTML = this.innerHTML;
            this.innerHTML = '<i class="fa-solid fa-check"></i>';
            this.classList.add('copied');
            setTimeout(() => {
                this.innerHTML = originalHTML;
                this.classList.remove('copied');
            }, 1500);
        });
    });

    // 2. Retroceder / Deshacer Punto por Punto
    document.getElementById('btn-undo-coord-point')?.addEventListener('click', () => {
        window.deshacerUltimoPunto();
    });

    // 3. Limpiar Todas las Coordenadas
    document.getElementById('btn-clear-all-coords')?.addEventListener('click', () => {
        window.limpiarTodasCoordenadas();
    });

    // Listener de clics en el mapa para capturar coordenadas
    window.mapaLeaflet.on('click', function(e) {
        if (!window.drawingState.active) return;
        window.capturarNuevaCoordenada(e.latlng);
    });
});

// ─── DIBUJAR SECTORES OFICIALES 1, 2 Y 3 ───
function dibujarSectoresOficiales() {
    if (!window.mapaLeaflet || !window.officialSectorsLayerGroup || !window.SECTORES_OFICIALES_CARMEN) return;

    window.officialSectorsLayerGroup.clearLayers();

    window.SECTORES_OFICIALES_CARMEN.forEach(sec => {
        const poly = L.polygon(sec.coords, {
            color: sec.strokeColor || sec.color,
            weight: 3,
            fillColor: sec.color,
            fillOpacity: 0.32
        });

        // Etiqueta permanente centrada sobre cada sector
        poly.bindTooltip(`
            <div style="--badge-border: ${sec.strokeColor}; color: ${sec.strokeColor}; font-weight: 900; font-size: 11px;">
                <i class="fa-solid fa-map"></i> ${sec.badge || sec.nombre}
            </div>
        `, {
            permanent: true,
            direction: 'center',
            className: 'sector-permanent-badge'
        });

        window.officialSectorsLayerGroup.addLayer(poly);
    });
}

// ─── ACTIVAR MODO TRAZADO / FIJAR COORDENADAS ───
window.activarModoTrazado = function() {
    window.drawingState.active = true;

    // Activar puntero fino
    const mapEl = document.getElementById('mapa-solicitudes');
    if (mapEl) mapEl.classList.add('fine-cursor-mode');

    // Cambiar estado visual del botón de icono
    const btn = document.getElementById('btn-toggle-capture-mode');
    if (btn) btn.classList.add('active-mode');

    // Abrir widget compacto de lista
    const drawer = document.getElementById('coords-sidebar-drawer');
    if (drawer) drawer.classList.add('show');
};

// ─── DESACTIVAR MODO TRAZADO ───
window.desactivarModoTrazado = function() {
    window.drawingState.active = false;

    const mapEl = document.getElementById('mapa-solicitudes');
    if (mapEl) mapEl.classList.remove('fine-cursor-mode');

    const btn = document.getElementById('btn-toggle-capture-mode');
    if (btn) btn.classList.remove('active-mode');
};

// ─── CAPTURAR COORDENADA CON PUNTERO FINO ───
window.capturarNuevaCoordenada = function(latlng) {
    const points = window.drawingState.points;
    const index = points.length + 1;

    // Marcador de punto fino
    let markerIcon;
    if (index === 1) {
        // Punto inicial #1 fino con halo pulsante
        markerIcon = L.divIcon({
            className: 'start-node-pin',
            html: `
                <div class="start-point-indicator" title="Punto Inicial #1 (Haz clic aquí para cerrar)">
                    <div class="pulse-ring"></div>
                    <div class="inner-dot"></div>
                </div>
            `,
            iconSize: [16, 16],
            iconAnchor: [8, 8]
        });
    } else {
        // Vértice fino secundario (punto micro de 7px)
        markerIcon = L.divIcon({
            className: 'fine-vertex-pin',
            html: `<div class="fine-vertex-dot"></div>`,
            iconSize: [8, 8],
            iconAnchor: [4, 4]
        });
    }

    const marker = L.marker([latlng.lat, latlng.lng], { icon: markerIcon, zIndexOffset: 1000 + index });

    // CIERRE ESTRICTO: Solo se cierra al hacer clic DIRECTAMENTE sobre el marcador inicial #1
    if (index === 1) {
        marker.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            if (window.drawingState.points.length >= 3) {
                window.finalizarYCerrarPoligono();
            }
        });
        window.drawingState.startMarker = marker;
    }

    window.customDrawLayerGroup.addLayer(marker);

    // Guardar objeto de coordenada
    const coordObj = {
        id: 'pt-' + Date.now() + '-' + index,
        index: index,
        lat: latlng.lat,
        lng: latlng.lng,
        marker: marker
    };
    points.push(coordObj);

    // Actualizar la polilínea dinámica
    const latLngArray = points.map(p => [p.lat, p.lng]);
    if (!window.drawingState.polyline) {
        window.drawingState.polyline = L.polyline(latLngArray, {
            color: '#4ade80',
            weight: 2,
            dashArray: '3, 4'
        }).addTo(window.customDrawLayerGroup);
    } else {
        window.drawingState.polyline.setLatLngs(latLngArray);
    }

    window.renderizarListaLateralCoordenadas();
};

// ─── RETROCEDER / DESHACER PUNTO POR PUNTO ───
window.deshacerUltimoPunto = function() {
    const points = window.drawingState.points;
    if (points.length === 0) return;

    // Si había un polígono cerrado sombreado, removerlo
    if (window.drawingState.closedPolygon) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.closedPolygon);
        window.drawingState.closedPolygon = null;
    }

    const lastPoint = points.pop();
    if (lastPoint && lastPoint.marker) {
        window.customDrawLayerGroup.removeLayer(lastPoint.marker);
    }

    // Reajustar la polilínea
    if (points.length > 0) {
        const latLngArray = points.map(p => [p.lat, p.lng]);
        if (!window.drawingState.polyline) {
            window.drawingState.polyline = L.polyline(latLngArray, {
                color: '#4ade80',
                weight: 2,
                dashArray: '3, 4'
            }).addTo(window.customDrawLayerGroup);
        } else {
            window.drawingState.polyline.setLatLngs(latLngArray);
        }
    } else if (window.drawingState.polyline) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.polyline);
        window.drawingState.polyline = null;
    }

    window.renderizarListaLateralCoordenadas();
};

// ─── RENDERIZAR LISTA PEQUEÑA Y COMPACTA DE COORDENADAS PARA COPIAR ───
window.renderizarListaLateralCoordenadas = function() {
    const listContainer = document.getElementById('coords-items-list');
    const totalBadge = document.getElementById('coords-total-badge');
    const points = window.drawingState.points;

    if (totalBadge) totalBadge.innerText = points.length;
    if (!listContainer) return;

    if (points.length === 0) {
        listContainer.innerHTML = `
            <div class="coords-empty-compact">
                <span>Haz clic en el mapa para marcar puntos.</span>
            </div>
        `;
        return;
    }

    let html = '';
    points.forEach((p, idx) => {
        const strCoords = `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`;
        html += `
            <div class="coord-compact-item" id="card-${p.id}">
                <div class="coord-compact-info">
                    <span class="coord-compact-tag">#${idx + 1}</span>
                    <span class="coord-compact-text">${strCoords}</span>
                </div>
                <button class="btn-compact-copy" onclick="window.copiarCoordenadaIndividual('${strCoords}', this)" title="Copiar">
                    <i class="fa-solid fa-copy"></i>
                </button>
            </div>
        `;
    });

    listContainer.innerHTML = html;
};

// ─── COPIAR COORDENADA INDIVIDUAL CON FEEDBACK VISUAL ───
window.copiarCoordenadaIndividual = function(texto, btn) {
    navigator.clipboard.writeText(texto).then(() => {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        btn.classList.add('copied');
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('copied');
        }, 1500);
    });
};

// ─── LIMPIAR TODAS LAS COORDENADAS ───
window.limpiarTodasCoordenadas = function() {
    window.drawingState.points.forEach(p => {
        if (p.marker) window.customDrawLayerGroup.removeLayer(p.marker);
    });
    window.drawingState.points = [];

    if (window.drawingState.polyline) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.polyline);
        window.drawingState.polyline = null;
    }

    if (window.drawingState.closedPolygon) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.closedPolygon);
        window.drawingState.closedPolygon = null;
    }

    window.renderizarListaLateralCoordenadas();
};

// ─── CERRAR EN LA COORDENADA NÚMERO 1 Y SOMBREADO INTERIOR ───
window.finalizarYCerrarPoligono = function() {
    const points = window.drawingState.points;
    if (points.length < 3) return;

    window.drawingState.lastDrawnPolygonCoords = points.map(p => [p.lat, p.lng]);

    // Eliminar polilínea temporal
    if (window.drawingState.polyline) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.polyline);
        window.drawingState.polyline = null;
    }

    // Dibujar el polígono cerrado con SOMBREADO INTERIOR
    if (window.drawingState.closedPolygon) {
        window.customDrawLayerGroup.removeLayer(window.drawingState.closedPolygon);
    }

    window.drawingState.closedPolygon = L.polygon(window.drawingState.lastDrawnPolygonCoords, {
        color: '#4ade80',
        weight: 3,
        fillColor: '#4ade80',
        fillOpacity: 0.35
    }).addTo(window.customDrawLayerGroup);

    // Copiar automáticamente al portapapeles las coordenadas del polígono cerrado
    const textoArray = JSON.stringify(window.drawingState.lastDrawnPolygonCoords, null, 2);
    navigator.clipboard.writeText(textoArray);

    // Flash feedback en el botón de copiar
    const copyBtn = document.getElementById('btn-copy-all-coords');
    if (copyBtn) {
        const orig = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
        setTimeout(() => copyBtn.innerHTML = orig, 1500);
    }

    // Desactivar modo trazado y volver puntero a normal
    window.desactivarModoTrazado();
};

// Puntos de Interés Fijos Clasificados por Grupos
function dibujarPuntosReferencia() {
    if (!window.PUNTOS_REFERENCIA_CARMEN) return;

    if (window.mercadosLayerGroup) window.mercadosLayerGroup.clearLayers();
    if (window.areasVerdesLayerGroup) window.areasVerdesLayerGroup.clearLayers();
    if (window.saludLayerGroup) window.saludLayerGroup.clearLayers();
    if (window.puntosLimpiosLayerGroup) window.puntosLimpiosLayerGroup.clearLayers();
    if (window.puntosCriticosLayerGroup) window.puntosCriticosLayerGroup.clearLayers();
    if (window.basesOperativasLayerGroup) window.basesOperativasLayerGroup.clearLayers();

    window.PUNTOS_REFERENCIA_CARMEN.forEach(p => {
        const esSede = p.esSedePrincipal || (Math.abs(p.lat - (-12.037059)) < 0.0001 && Math.abs(p.lng - (-77.084233)) < 0.0001);

        let icon;
        if (esSede) {
            icon = L.divIcon({
                className: 'sede-pin-container',
                html: `
                    <div class="sede-landmark-pin" title="SEDE CENTRAL DE LIMPIEZA PÚBLICA">
                        <div class="sede-pulse-ring"></div>
                        <i class="fa-solid fa-building-shield"></i>
                    </div>
                `,
                iconSize: [48, 48],
                iconAnchor: [24, 24],
                popupAnchor: [0, -26]
            });
        } else {
            icon = L.divIcon({
                className: 'landmark-pin-container',
                html: `
                    <div class="modern-landmark-pin" style="--pin-color: ${p.color};">
                        <i class="fa-solid ${p.icono}"></i>
                    </div>
                `,
                iconSize: [36, 36],
                iconAnchor: [18, 18],
                popupAnchor: [0, -18]
            });
        }

        const marker = L.marker([p.lat, p.lng], { 
            icon: icon,
            zIndexOffset: esSede ? 2500 : 0
        });

        if (esSede) {
            marker.bindTooltip(`
                <div class="sede-tooltip-badge">
                    <span class="sede-dot-live"></span>
                    <strong>🏛️ SEDE LIMPIEZA PÚBLICA</strong>
                </div>
            `, {
                permanent: true,
                direction: 'top',
                offset: [0, -24],
                className: 'sede-permanent-leaflet-tooltip'
            });
            window.sedeLimpiezaMarker = marker;

            marker.bindPopup(`
                <div class="map-popup-card">
                    <div class="map-popup-header" style="color: #10b981;">
                        <div class="map-popup-header-title">
                            <i class="fa-solid fa-building-shield" style="font-size:13.5px; color:#10b981; flex-shrink:0;"></i>
                            <span>SEDE LIMPIEZA PÚBLICA</span>
                        </div>
                        <span class="map-popup-header-badge" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">
                            BASE FIJA
                        </span>
                    </div>
                    <div class="popup-desc-strip">
                        ${p.descripcion}
                    </div>
                    <div class="popup-address-strip" style="font-family:monospace; font-size:10px; color:var(--green-bright);">
                        <i class="fa-solid fa-location-crosshairs"></i>
                        <span>-12.037059, -77.084233 (Origen Fijo)</span>
                    </div>
                    <div class="map-popup-actions-grid">
                        <a href="https://www.google.com/maps/dir/?api=1&destination=-12.037059,-77.084233" target="_blank" class="btn-popup-grid gps" title="Abrir en Google Maps">
                            <i class="fa-solid fa-diamond-turn-right"></i> <span>Google Maps</span>
                        </a>
                        <button onclick="window.mapaLeaflet.flyTo([-12.037059, -77.084233], 18, { animate: true, duration: 1 })" class="btn-popup-grid ficha" title="Enfocar Sede Central en el mapa">
                            <i class="fa-solid fa-crosshairs"></i> <span>Enfocar</span>
                        </button>
                    </div>
                </div>
            `);
        } else {
            marker.bindPopup(`
                <div class="map-popup-card">
                    <div class="map-popup-header" style="color: ${p.color};">
                        <div class="map-popup-header-title">
                            <i class="fa-solid ${p.icono}" style="font-size:13px; flex-shrink:0;"></i>
                            <span title="${p.nombre}">${p.nombre}</span>
                        </div>
                        <span class="map-popup-header-badge" style="background: ${p.color}22; color: ${p.color};">
                            ${p.categoria}
                        </span>
                    </div>
                    <div class="popup-desc-strip" title="${p.descripcion}">
                        ${p.descripcion}
                    </div>
                    <div class="map-popup-actions-grid">
                        <a href="https://www.google.com/maps/dir/?api=1&origin=-12.037059,-77.084233&destination=${p.lat},${p.lng}" target="_blank" class="btn-popup-grid gps" title="Ver ruta en Google Maps desde la Sede de Limpieza Pública">
                            <i class="fa-solid fa-diamond-turn-right"></i> <span>Ruta GPS</span>
                        </a>
                        <button onclick="window.trazarRutaEnMapa(${p.lat}, ${p.lng}, '${(p.nombre || '').replace(/'/g, "\\'")}')" class="btn-popup-grid ruta" title="Trazar ruta desde la Sede de Limpieza Pública en este mapa">
                            <i class="fa-solid fa-route"></i> <span>Ver en Mapa</span>
                        </button>
                    </div>
                </div>
            `);
        }

        if (p.categoria === 'Punto Limpio') {
            window.puntosLimpiosLayerGroup.addLayer(marker);
        } else if (p.categoria === 'Punto Crítico') {
            window.puntosCriticosLayerGroup.addLayer(marker);
        } else if (p.categoria === 'Base Operativa') {
            window.basesOperativasLayerGroup.addLayer(marker);
        } else if (p.categoria === 'Mercado') {
            window.mercadosLayerGroup.addLayer(marker);
        } else if (p.categoria.includes('Ambiental') || p.categoria.includes('Áreas') || p.categoria.includes('Operaciones')) {
            window.areasVerdesLayerGroup.addLayer(marker);
        } else {
            window.saludLayerGroup.addLayer(marker);
        }
    });
}

// Icono según servicio ambiental
function getIconForService(servicio) {
    const s = (servicio || '').toLowerCase();
    if (s.includes('desmonte') || s.includes('escombro')) return 'fa-truck-ramp-box';
    if (s.includes('poda') || s.includes('árbol') || s.includes('arbol')) return 'fa-tree';
    if (s.includes('recicla') || s.includes('reciclable')) return 'fa-recycle';
    if (s.includes('basura') || s.includes('acumulación')) return 'fa-trash-can';
    if (s.includes('compost') || s.includes('organico') || s.includes('orgánico')) return 'fa-leaf';
    if (s.includes('grass') || s.includes('jardin') || s.includes('siembra') || s.includes('planta') || s.includes('herbácea')) return 'fa-seedling';
    if (s.includes('baldeo') || s.includes('desinfección') || s.includes('lavado')) return 'fa-shower';
    if (s.includes('denuncia') || s.includes('ruido') || s.includes('fiscaliza') || s.includes('clandestino')) return 'fa-shield-halved';
    return 'fa-location-dot';
}

// Colores Luminosos
function getVisualConfigForStatus(estado) {
    const e = (estado || '').toLowerCase();
    if (e.includes('pendiente')) {
        return {
            gradient: 'linear-gradient(135deg, #ff4757, #ff6b81)',
            solidColor: '#ff4757',
            glow: 'rgba(255, 71, 87, 0.7)',
            pulseClass: 'pulse-alert',
            label: 'Pendiente'
        };
    }
    if (e.includes('proceso') || e.includes('cuadrilla') || e.includes('ruta')) {
        return {
            gradient: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
            solidColor: '#f59e0b',
            glow: 'rgba(245, 158, 11, 0.7)',
            pulseClass: '',
            label: 'En Proceso'
        };
    }
    return {
        gradient: 'linear-gradient(135deg, #10b981, #34d399)',
        solidColor: '#10b981',
        glow: 'rgba(16, 185, 129, 0.7)',
        pulseClass: '',
        label: 'Completado'
    };
}

// Cambiar estado desde el mapa
window.cambiarEstadoDesdeMapa = async function(id, nuevoEstado) {
    try {
        const item = (window.dataGlobalSolicitudes || []).find(s => s.id === id);
        if (item) {
            item.estado = nuevoEstado;
            fetch('/api/solicitudes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, estado: nuevoEstado, accion: 'actualizar_estado' })
            }).catch(() => {});
            window.actualizarDashboardCompleto();
        }
    } catch (e) {}
};

// Mapa de Marcadores indexados por ID y Ticket
window.mapIncidentMarkers = {};

// Renderizar marcadores de incidentes en el mapa con filtros avanzados
window.actualizarMapa = function(solicitudes, filtroEstado = "TODOS", filtroSubgerencia = "TODAS", filtroSector = "TODOS", queryBusqueda = "") {
    if (!window.mapaLeaflet || !window.incidentsLayerGroup) return;

    window.incidentsLayerGroup.clearLayers();
    window.mapIncidentMarkers = {};

    const lista = solicitudes || window.dataGlobalSolicitudes || [];
    const query = (queryBusqueda || '').toLowerCase().trim();

    const filtradas = lista.filter(s => {
        // Filtro de Estado
        if (filtroEstado && filtroEstado !== "TODOS") {
            if ((s.estado || '').toLowerCase() !== filtroEstado.toLowerCase()) return false;
        }

        // Filtro de Subgerencia
        if (filtroSubgerencia && filtroSubgerencia !== "TODAS") {
            if ((s.subgerencia || '').toUpperCase() !== filtroSubgerencia.toUpperCase()) return false;
        }

        // Filtro de Búsqueda
        if (query) {
            const matchTicket = s.ticket && s.ticket.toLowerCase().includes(query);
            const matchId = String(s.id).includes(query);
            const matchNombre = s.nombre && s.nombre.toLowerCase().includes(query);
            const matchDir = s.direccion && s.direccion.toLowerCase().includes(query);
            const matchServ = s.tipo_servicio && s.tipo_servicio.toLowerCase().includes(query);
            if (!matchTicket && !matchId && !matchNombre && !matchDir && !matchServ) return false;
        }

        return true;
    });

    // Actualizar píldora de contadores dinámicos del mapa
    const elTot = document.getElementById('stats-map-total');
    const elPen = document.getElementById('stats-map-pendientes');
    const elProc = document.getElementById('stats-map-proceso');
    const elComp = document.getElementById('stats-map-resueltos');

    if (elTot) elTot.innerText = filtradas.length;
    if (elPen) elPen.innerText = filtradas.filter(s => (s.estado || '').toLowerCase() === 'pendiente').length;
    if (elProc) elProc.innerText = filtradas.filter(s => (s.estado || '').toLowerCase().includes('proceso')).length;
    if (elComp) elComp.innerText = filtradas.filter(s => (s.estado || '').toLowerCase() === 'completado').length;

    const boundsGroup = [];

    filtradas.forEach(s => {
        let coords = { lat: parseFloat(s.lat), lng: parseFloat(s.lng) };
        if (isNaN(coords.lat) || isNaN(coords.lng) || (coords.lat === 0 && coords.lng === 0) || (coords.lat > -11.9 || coords.lat < -12.1)) {
            coords = window.georreferenciarDireccion(s.direccion, s.id);
            s.lat = coords.lat;
            s.lng = coords.lng;
        }

        boundsGroup.push([coords.lat, coords.lng]);

        const visual = getVisualConfigForStatus(s.estado);
        const iconName = getIconForService(s.tipo_servicio);
        const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[s.subgerencia]) || { nombre: 'GDA', color: '#4ade80' };
        const ticketDisplay = s.ticket || ('MCLR-2026-' + UtilitiesFormatString(s.id));

        const customIcon = L.divIcon({
            className: 'modern-incident-pin-wrapper',
            html: `
                <div class="modern-incident-pin ${visual.pulseClass}" style="
                    background: ${visual.gradient};
                    box-shadow: 0 4px 14px ${visual.glow}, 0 0 0 3px #ffffff;
                ">
                    <i class="fa-solid ${iconName}"></i>
                </div>
            `,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
            popupAnchor: [0, -18]
        });

        const urlVisual = window.formatearUrlFoto ? window.formatearUrlFoto(s.foto) : null;
        const urlOriginal = window.obtenerUrlOriginalFoto ? window.obtenerUrlOriginalFoto(s.foto) : (urlVisual || '');

        const photoPopupHTML = urlVisual ? `
            <div class="map-popup-photo-compact" title="Clic para ampliar foto" onclick="window.abrirVisorFoto('${urlVisual}', '${escaparHTML(s.tipo_servicio)}', '${escaparHTML(s.nombre)}', '${escaparHTML(s.direccion)}', '${urlOriginal}')">
                <img src="${urlVisual}" alt="Foto #${s.id}" loading="lazy" onerror="this.parentElement.style.display='none'">
                <div class="map-photo-overlay-compact"><i class="fa-solid fa-expand"></i> Ver foto de evidencia</div>
            </div>
        ` : '';

        // Contacto telefónico y WhatsApp según estado con nombre del vecino
        const telLimpio = (s.contacto || '').replace(/\D/g, '');
        const urlWaIncidente = window.generarUrlWhatsappSolicitud ? window.generarUrlWhatsappSolicitud(s) : (telLimpio ? `https://wa.me/51${telLimpio}` : '');
        const vecinoNombre = s.nombre && s.nombre.trim() ? escaparHTML(s.nombre) : 'No registrado';
        const contactoTexto = s.contacto && s.contacto.trim() ? escaparHTML(s.contacto) : 'No registrado';
        const detalleTexto = s.detalle && s.detalle.trim() ? escaparHTML(s.detalle) : 'Sin observaciones';
        const direccionTexto = s.direccion && s.direccion.trim() ? escaparHTML(s.direccion) : 'Carmen de la Legua Reynoso';

        const popupHTML = `
            <div class="map-popup-card">
                <div class="map-popup-header" style="color: ${visual.solidColor};">
                    <div class="map-popup-header-title">
                        <i class="fa-solid ${iconName}" style="font-size:13.5px; flex-shrink:0;"></i>
                        <span title="${escaparHTML(s.tipo_servicio)}">${escaparHTML(s.tipo_servicio)}</span>
                    </div>
                    <span class="map-popup-header-badge" style="background: rgba(2, 132, 199, 0.2); color: #38bdf8;">
                        ${escaparHTML(ticketDisplay)}
                    </span>
                </div>

                <div class="popup-meta-row">
                    <span class="popup-tag-compact" style="background: rgba(52, 211, 153, 0.15); color: ${subInfo.color};">
                        ${subInfo.nombre}
                    </span>
                    <span class="popup-time-badge">
                        <i class="fa-regular fa-clock"></i> ${(s.fecha || '').replace('T', ' ')}
                    </span>
                </div>

                ${photoPopupHTML}

                <div class="popup-address-strip" title="${direccionTexto}">
                    <i class="fa-solid fa-location-dot" style="color: #4ade80; font-size:11px; flex-shrink:0;"></i>
                    <span class="address-text">${direccionTexto}</span>
                </div>

                <div class="popup-bento-grid">
                    <div class="popup-bento-cell">
                        <span class="cell-label"><i class="fa-solid fa-user"></i> VECINO</span>
                        <span class="cell-val" title="${vecinoNombre}">${vecinoNombre}</span>
                    </div>
                    <div class="popup-bento-cell">
                        <span class="cell-label"><i class="fa-solid fa-phone"></i> CONTACTO</span>
                        <span class="cell-val">
                            ${s.contacto ? `
                                <a href="tel:${s.contacto}" onclick="window.contactarVecinoLlamadaYWhatsapp(event, ${s.id})" title="Llamar y WhatsApp a ${vecinoNombre}" style="color:var(--green-bright); text-decoration:none; font-weight:700;">
                                    ${contactoTexto}
                                </a>
                            ` : `<span style="color:var(--text-muted); font-weight:500;">No reg.</span>`}
                        </span>
                    </div>
                    <div class="popup-bento-cell">
                        <span class="cell-label"><i class="fa-solid fa-circle" style="color: ${visual.solidColor}; font-size: 6.5px;"></i> ESTADO</span>
                        <span class="cell-val" style="color: ${visual.solidColor}; font-weight:800;">${visual.label}</span>
                    </div>
                    <div class="popup-bento-cell">
                        <span class="cell-label"><i class="fa-solid fa-comment-dots"></i> DETALLE</span>
                        <span class="cell-val" title="${detalleTexto}">${detalleTexto}</span>
                    </div>
                </div>

                <div class="map-popup-actions-grid">
                    <a href="https://www.google.com/maps/dir/?api=1&origin=-12.037059,-77.084233&destination=${coords.lat},${coords.lng}" target="_blank" class="btn-popup-grid gps" title="Ver ruta en Google Maps desde la Sede">
                        <i class="fa-solid fa-diamond-turn-right"></i> <span>Ruta GPS</span>
                    </a>
                    <button onclick="window.trazarRutaEnMapa(${coords.lat}, ${coords.lng}, '${(s.direccion || s.tipo_servicio || 'Solicitud #' + s.id).replace(/'/g, "\\'")}')" class="btn-popup-grid ruta" title="Trazar ruta desde la Sede de Limpieza Pública">
                        <i class="fa-solid fa-route"></i> <span>Ver en Mapa</span>
                    </button>
                    ${urlWaIncidente ? `
                        <a href="${urlWaIncidente}" target="_blank" class="btn-popup-grid wa" title="Enviar WhatsApp a ${vecinoNombre}">
                            <i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span>
                        </a>
                    ` : `
                        <button class="btn-popup-grid wa" style="opacity:0.45; cursor:not-allowed; background:rgba(255,255,255,0.06); color:var(--text-muted);" title="Sin teléfono para WhatsApp" disabled>
                            <i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span>
                        </button>
                    `}
                    <button onclick="if(window.verFichaTecnica) window.verFichaTecnica(${s.id})" class="btn-popup-grid ficha" title="Ver ficha técnica completa">
                        <i class="fa-solid fa-file-invoice"></i> <span>Ficha</span>
                    </button>
                    ${s.estado === 'Pendiente' ? `
                        <button onclick="cambiarEstadoDesdeMapa(${s.id}, 'En Proceso')" class="btn-popup-grid despachar" style="grid-column: span 2;" title="Despachar cuadrilla a atender requerimiento">
                            <i class="fa-solid fa-truck-pickup"></i> <span>Despachar Cuadrilla</span>
                        </button>
                    ` : ''}
                    ${s.estado === 'En Proceso' ? `
                        <button onclick="cambiarEstadoDesdeMapa(${s.id}, 'Completado')" class="btn-popup-grid resolver" style="grid-column: span 2;" title="Finalizar y marcar como completado">
                            <i class="fa-solid fa-circle-check"></i> <span>Resolver Solicitud</span>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        const marker = L.marker([coords.lat, coords.lng], { icon: customIcon });
        marker.bindPopup(popupHTML);
        window.incidentsLayerGroup.addLayer(marker);

        // Guardar referencia para búsqueda directa
        window.mapIncidentMarkers[s.id] = marker;
        if (s.ticket) window.mapIncidentMarkers[s.ticket.toUpperCase()] = marker;
    });

    if (boundsGroup.length > 0 && (filtroEstado !== "TODOS" || query)) {
        try {
            const bounds = L.latLngBounds(boundsGroup);
            window.mapaLeaflet.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
        } catch (e) {}
    }
};

// Helper para formato de tickets
function UtilitiesFormatString(id) {
    const num = parseInt(id) || 1;
    return String(num).padStart(4, '0');
}

// Búsqueda interactiva en el mapa
window.buscarEnMapa = function(query) {
    if (!query || !window.mapaLeaflet) return;
    const q = query.toLowerCase().trim();
    const item = (window.dataGlobalSolicitudes || []).find(s => 
        (s.ticket && s.ticket.toLowerCase().includes(q)) ||
        (String(s.id) === q) ||
        (s.nombre && s.nombre.toLowerCase().includes(q)) ||
        (s.direccion && s.direccion.toLowerCase().includes(q))
    );
    if (item && window.mapIncidentMarkers[item.id]) {
        const marker = window.mapIncidentMarkers[item.id];
        const latLng = marker.getLatLng();
        window.mapaLeaflet.flyTo([latLng.lat, latLng.lng], 18, { animate: true, duration: 1 });
        marker.openPopup();
    }
};

// ─── 🛣️ ENRUTAMIENTO DIRECTO EN EL MISMO MAPA (SIG AMBIENTAL) ───
window.activeRouteState = {
    destLat: null,
    destLng: null,
    destNombre: '',
    useUserGps: false,
    userCoords: null
};

// Trazar Ruta Vehicular/Operativa en el mismo mapa
window.trazarRutaEnMapa = async function(destLat, destLng, destNombre = 'Punto Destino') {
    if (!window.mapaLeaflet || !window.activeRouteLayerGroup) return;

    // Cerrar cualquier popup abierto
    window.mapaLeaflet.closePopup();

    // Guardar estado actual
    window.activeRouteState.destLat = destLat;
    window.activeRouteState.destLng = destLng;
    window.activeRouteState.destNombre = destNombre;

    // Determinar Origen: Sede de Limpieza Pública (-12.037059, -77.084233)
    let originLat = -12.037059;
    let originLng = -77.084233;
    let originNombre = "Sede de Limpieza Pública";

    if (window.activeRouteState.useUserGps && window.activeRouteState.userCoords) {
        originLat = window.activeRouteState.userCoords.lat;
        originLng = window.activeRouteState.userCoords.lng;
        originNombre = "Su Ubicación GPS";
    }

    // Actualizar elementos del Panel Flotante en el mapa
    const panel = document.getElementById('map-route-panel');
    const elOrigin = document.getElementById('route-panel-origin');
    const elDest = document.getElementById('route-panel-dest');
    const elDist = document.getElementById('route-panel-distance');
    const elDur = document.getElementById('route-panel-duration');
    const btnClearToolbar = document.getElementById('btn-toolbar-clear-route');

    if (panel) panel.style.display = 'flex';
    if (btnClearToolbar) btnClearToolbar.style.display = 'inline-flex';
    if (elOrigin) elOrigin.innerText = originNombre;
    if (elDest) elDest.innerText = destNombre;
    if (elDist) elDist.innerText = 'Calculando...';
    if (elDur) elDur.innerText = '...';

    // Limpiar capas previas de ruta
    window.activeRouteLayerGroup.clearLayers();

    // Consultar servicio de enrutamiento OSRM
    let routeCoords = [];
    let distanceMeters = 0;
    let durationSeconds = 0;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4500);

        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson`;
        const res = await fetch(osrmUrl, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
            const data = await res.json();
            if (data.routes && data.routes.length > 0) {
                const r = data.routes[0];
                routeCoords = r.geometry.coordinates.map(c => [c[1], c[0]]); // [lat, lng]
                distanceMeters = r.distance;
                durationSeconds = r.duration;
            }
        }
    } catch (e) {
        console.warn('Servicio OSRM no disponible o timeout, usando trazado vial estimado:', e.message);
    }

    // Fallback si no hay conexión o falla OSRM
    if (routeCoords.length === 0) {
        routeCoords = [
            [originLat, originLng],
            [destLat, destLng]
        ];
        // Distancia Haversine
        const R = 6371e3;
        const φ1 = originLat * Math.PI / 180;
        const φ2 = destLat * Math.PI / 180;
        const Δφ = (destLat - originLat) * Math.PI / 180;
        const Δλ = (destLng - originLng) * Math.PI / 180;
        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        distanceMeters = R * c * 1.25;
        durationSeconds = ((distanceMeters / 1000) / 25) * 3600;
    }

    // Formatear distancias y tiempos
    const distText = distanceMeters >= 1000 
        ? `${(distanceMeters / 1000).toFixed(1)} km` 
        : `${Math.round(distanceMeters)} m`;
    const durMins = Math.max(1, Math.round(durationSeconds / 60));
    const durText = `~${durMins} min`;

    if (elDist) elDist.innerText = distText;
    if (elDur) elDur.innerText = durText;

    // 1. Trazar Halo Luminoso Exterior
    const haloPolyline = L.polyline(routeCoords, {
        color: '#064e3b',
        weight: 9,
        opacity: 0.55,
        lineCap: 'round',
        lineJoin: 'round'
    });
    window.activeRouteLayerGroup.addLayer(haloPolyline);

    // 2. Trazar Línea de Ruta Principal Verde Esmeralda Vibrante
    const routePolyline = L.polyline(routeCoords, {
        color: '#10b981',
        weight: 4.5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
    });
    window.activeRouteLayerGroup.addLayer(routePolyline);

    // 3. Marcador de Inicio (A)
    const startIcon = L.divIcon({
        className: 'route-marker-icon',
        html: `
            <div class="route-pulse-marker start-point" title="Origen: ${originNombre}">
                <i class="fa-solid fa-truck-pickup"></i>
            </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
    });
    const startMarker = L.marker([originLat, originLng], { icon: startIcon });
    startMarker.bindPopup(`
        <div style="font-family:'Inter',sans-serif; padding:4px;">
            <strong style="color:#059669; font-size:12px;"><i class="fa-solid fa-circle-dot"></i> Punto de Partida:</strong>
            <p style="margin:4px 0 0 0; font-size:11.5px; color:var(--text-primary); font-weight:600;">${originNombre}</p>
        </div>
    `);
    window.activeRouteLayerGroup.addLayer(startMarker);

    // 4. Marcador de Llegada (B)
    const endIcon = L.divIcon({
        className: 'route-marker-icon',
        html: `
            <div class="route-pulse-marker end-point" title="Destino: ${destNombre}">
                <i class="fa-solid fa-flag-checkered"></i>
            </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
    });
    const endMarker = L.marker([destLat, destLng], { icon: endIcon });
    endMarker.bindPopup(`
        <div style="font-family:'Inter',sans-serif; padding:4px;">
            <strong style="color:#ef4444; font-size:12px;"><i class="fa-solid fa-location-dot"></i> Destino:</strong>
            <p style="margin:4px 0 0 0; font-size:11.5px; color:var(--text-primary); font-weight:600;">${destNombre}</p>
            <div style="margin-top:6px; font-size:11px; color:var(--green-bright); font-weight:700;">
                <i class="fa-solid fa-road"></i> ${distText} • <i class="fa-solid fa-stopwatch"></i> ${durText}
            </div>
        </div>
    `);
    window.activeRouteLayerGroup.addLayer(endMarker);

    // 5. Ajustar vista para encuadrar la ruta completa
    try {
        const bounds = routePolyline.getBounds();
        window.mapaLeaflet.fitBounds(bounds, {
            padding: [60, 60],
            maxZoom: 17,
            animate: true,
            duration: 0.8
        });
    } catch (e) {}
};

// Alternar entre Base Operativa Municipal y Ubicación GPS del Dispositivo
window.alternarOrigenRuta = function() {
    if (!window.activeRouteState.destLat) return;

    if (!window.activeRouteState.useUserGps) {
        if (!navigator.geolocation) {
            alert('La geolocalización no está disponible en este dispositivo.');
            return;
        }
        const btnOrigin = document.getElementById('btn-route-origin-text');
        if (btnOrigin) btnOrigin.innerText = 'Obteniendo GPS...';

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                window.activeRouteState.useUserGps = true;
                window.activeRouteState.userCoords = {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude
                };
                if (btnOrigin) btnOrigin.innerText = 'Usar Sede Limpieza';
                window.trazarRutaEnMapa(
                    window.activeRouteState.destLat,
                    window.activeRouteState.destLng,
                    window.activeRouteState.destNombre
                );
            },
            (err) => {
                alert('No se pudo obtener la posición GPS. Se continuará desde la Sede de Limpieza Pública.');
                if (btnOrigin) btnOrigin.innerText = 'Usar mi GPS';
            },
            { enableHighAccuracy: true, timeout: 6000 }
        );
    } else {
        window.activeRouteState.useUserGps = false;
        const btnOrigin = document.getElementById('btn-route-origin-text');
        if (btnOrigin) btnOrigin.innerText = 'Usar mi GPS';
        window.trazarRutaEnMapa(
            window.activeRouteState.destLat,
            window.activeRouteState.destLng,
            window.activeRouteState.destNombre
        );
    }
};

// Limpiar la ruta activa del mapa
window.limpiarRutaActiva = function() {
    if (window.activeRouteLayerGroup) {
        window.activeRouteLayerGroup.clearLayers();
    }
    window.activeRouteState = {
        destLat: null,
        destLng: null,
        destNombre: '',
        useUserGps: false,
        userCoords: null
    };

    const panel = document.getElementById('map-route-panel');
    if (panel) panel.style.display = 'none';

    const btnClearToolbar = document.getElementById('btn-toolbar-clear-route');
    if (btnClearToolbar) btnClearToolbar.style.display = 'none';
};


