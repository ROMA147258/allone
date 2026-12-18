// --- GESTIÓN DE BANDEJA DE SOLICITUDES Y DESPACHO OPERATIVO (GDA - EcoMCLR) ---

// ─── 0. PARSEADOR UNIVERSAL DE FECHA Y HORA REAL ───
window.parsearFechaUniversal = function(str) {
    if (!str) return new Date();
    if (str instanceof Date) return str;
    const s = String(str).trim();
    
    // 1. Probar parsing directo
    let d = new Date(s);
    if (!isNaN(d.getTime())) return d;
    
    // 2. Probar reemplazando espacio por 'T'
    if (s.includes(' ')) {
        d = new Date(s.replace(' ', 'T'));
        if (!isNaN(d.getTime())) return d;
    }
    
    // 3. Formato latino: DD/MM/YYYY HH:mm:ss o DD/MM/YYYY
    const matchLatino = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (matchLatino) {
        const dia = parseInt(matchLatino[1], 10);
        const mes = parseInt(matchLatino[2], 10) - 1;
        const anio = parseInt(matchLatino[3], 10);
        const hora = matchLatino[4] ? parseInt(matchLatino[4], 10) : 0;
        const min = matchLatino[5] ? parseInt(matchLatino[5], 10) : 0;
        const seg = matchLatino[6] ? parseInt(matchLatino[6], 10) : 0;
        return new Date(anio, mes, dia, hora, min, seg);
    }
    
    // 4. Formato ISO: YYYY-MM-DD HH:mm:ss
    const matchIso = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (matchIso) {
        const anio = parseInt(matchIso[1], 10);
        const mes = parseInt(matchIso[2], 10) - 1;
        const dia = parseInt(matchIso[3], 10);
        const hora = matchIso[4] ? parseInt(matchIso[4], 10) : 0;
        const min = matchIso[5] ? parseInt(matchIso[5], 10) : 0;
        const seg = matchIso[6] ? parseInt(matchIso[6], 10) : 0;
        return new Date(anio, mes, dia, hora, min, seg);
    }
    
    return new Date();
};

// ─── CÁLCULO AUTOMÁTICO DE SEMÁFORO Y SLA (PLAZOS DE ATENCIÓN) ───
window.calcularSLA = function(fechaStr, estado) {
    if (estado === 'Completado' || estado === 'Atendido') {
        return {
            nivel: 'CUMPLIDO',
            horas: 0,
            badgeHTML: '<span class="sla-badge sla-cumplido" title="Solicitud atendida y resuelta dentro de procedimiento"><i class="fa-solid fa-circle-check"></i> Resuelto</span>'
        };
    }

    const fechaObj = window.parsearFechaUniversal(fechaStr);
    const diffMs = Date.now() - fechaObj.getTime();
    const diffHoras = Math.max(0, diffMs / (1000 * 60 * 60));

    if (diffHoras < 12) {
        return {
            nivel: 'OPTIMO',
            horas: diffHoras,
            badgeHTML: `<span class="sla-badge sla-optimo" title="Plazo óptimo: transcurrido ${diffHoras.toFixed(1)}h"><i class="fa-solid fa-circle-check"></i> &lt;12h Óptimo</span>`
        };
    } else if (diffHoras < 24) {
        return {
            nivel: 'ALERTA',
            horas: diffHoras,
            badgeHTML: `<span class="sla-badge sla-alerta" title="Atención prioritaria: transcurrido ${diffHoras.toFixed(1)}h"><i class="fa-solid fa-clock"></i> ${diffHoras.toFixed(0)}h Alerta</span>`
        };
    } else {
        return {
            nivel: 'VENCIDO',
            horas: diffHoras,
            badgeHTML: `<span class="sla-badge sla-vencido" title="¡SLA Vencido (>24h)! Transcurrido ${diffHoras.toFixed(1)}h"><i class="fa-solid fa-triangle-exclamation"></i> &gt;24h Vencido</span>`
        };
    }
};

// ─── ASIGNACIÓN DE CUADRILLA O INSPECTOR OPERATIVO ───
window.asignarCuadrilla = function(id, cuadrilla) {
    if (!window.dataGlobalSolicitudes) return;
    const sol = window.dataGlobalSolicitudes.find(s => String(s.id) === String(id));
    if (!sol) return;

    sol.cuadrilla = cuadrilla;

    // Si estaba pendiente y se le asigna cuadrilla, auto-promover a 'En Proceso'
    if (sol.estado === 'Pendiente' && cuadrilla && cuadrilla !== 'Sin Asignar') {
        sol.estado = 'En Proceso';
    }

    try {
        localStorage.setItem('cachedGdaSolicitudes', JSON.stringify(window.dataGlobalSolicitudes));
    } catch (e) {}

    // Notificar al backend de forma asíncrona si hay endpoint disponible
    fetch(`/api/solicitudes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cuadrilla: cuadrilla, estado: sol.estado })
    }).catch(() => {});

    if (window.mostrarNotificacionToast) {
        window.mostrarNotificacionToast(
            cuadrilla === 'Sin Asignar' 
                ? `Ticket #${id} desasignado de cuadrilla.` 
                : `Ticket #${id} asignado a ${cuadrilla}.`,
            'info'
        );
    }

    // Refrescar vistas
    if (window.aplicarFiltrosBandeja) {
        window.aplicarFiltrosBandeja();
    }
    if (window.actualizarKPIsOperativos) {
        window.actualizarKPIsOperativos();
    }
};

// ─── 1. RENDERIZAR TABLA INTERACTIVA DE BANDEJA DE GESTIÓN ───
window.renderizarTabla = function(solicitudes) {
    const tbody = document.getElementById('tabla-body');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!solicitudes || solicitudes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="12" style="text-align: center; padding: 36px; color: var(--text-secondary);"><i class="fa-solid fa-inbox" style="font-size: 32px; margin-bottom: 10px; color: var(--text-muted); display: block;"></i>No se encontraron solicitudes con los filtros seleccionados.</td></tr>';
        return;
    }

    solicitudes.forEach((s) => {
        const tr = document.createElement('tr');
        
        // Formatear Fecha y Hora Real
        const fechaObj = window.parsearFechaUniversal(s.fecha);
        const fechaFormateada = fechaObj.toLocaleString('es-PE', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });

        // Clase del Badge según el Estado
        let classEstado = 'pendiente';
        if (s.estado === 'En Proceso') classEstado = 'proceso';
        if (s.estado === 'Completado') classEstado = 'completado';

        const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[s.subgerencia]) || { nombre: 'GDA', color: '#3b82f6' };

        // Cálculo Automático de SLA
        const slaInfo = window.calcularSLA(s.fecha, s.estado);

        // Cuadrilla Asignada
        const cuadrillaActual = s.cuadrilla || 'Sin Asignar';
        const cuadrillaSelectHTML = `
            <select class="cuadrilla-select" onchange="window.asignarCuadrilla(${s.id}, this.value)" title="Asignar cuadrilla operativa o inspector a este ticket">
                <option value="Sin Asignar" ${cuadrillaActual === 'Sin Asignar' ? 'selected' : ''}>⚠️ Sin Asignar</option>
                <option value="Cuadrilla 1 Limpieza Norte" ${cuadrillaActual === 'Cuadrilla 1 Limpieza Norte' ? 'selected' : ''}>🧹 Cuadrilla 1 Limpieza Norte</option>
                <option value="Cuadrilla 2 Limpieza Reynoso/Sur" ${cuadrillaActual === 'Cuadrilla 2 Limpieza Reynoso/Sur' ? 'selected' : ''}>🚛 Cuadrilla 2 Limpieza Reynoso/Sur</option>
                <option value="Cuadrilla 3 Poda y Jardines" ${cuadrillaActual === 'Cuadrilla 3 Poda y Jardines' ? 'selected' : ''}>🌿 Cuadrilla 3 Poda y Jardines</option>
                <option value="Inspector Fiscalización" ${cuadrillaActual === 'Inspector Fiscalización' ? 'selected' : ''}>⚖️ Inspector Fiscalización</option>
                <option value="Equipo Serenazgo" ${cuadrillaActual === 'Equipo Serenazgo' ? 'selected' : ''}>🚨 Equipo Serenazgo</option>
            </select>
        `;

        // Select de cambio de estado
        const selectHTML = `
            <select class="action-select" onchange="cambiarEstadoSolicitud(${s.id}, this.value)">
                <option value="Pendiente" ${s.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                <option value="En Proceso" ${s.estado === 'En Proceso' ? 'selected' : ''}>En Cuadrilla</option>
                <option value="Completado" ${s.estado === 'Completado' ? 'selected' : ''}>Atendido</option>
            </select>
        `;

        // Procesar Foto de Evidencia para visualización directa
        const urlVisual = window.formatearUrlFoto ? window.formatearUrlFoto(s.foto, s.tipo_servicio, s.id, s.subgerencia) : null;
        const urlOriginal = window.obtenerUrlOriginalFoto ? window.obtenerUrlOriginalFoto(s.foto, s.tipo_servicio, s.id) : (urlVisual || '');

        const photoCellHTML = urlVisual ? `
            <td style="text-align: center; width: 75px;">
                <div class="table-photo-preview" title="Clic para ampliar foto de evidencia #${s.id}" onclick="window.abrirVisorFoto('${urlVisual}', '${escaparHTML(s.tipo_servicio)}', '${escaparHTML(s.nombre)}', '${escaparHTML(s.direccion)}', '${urlOriginal}')">
                    <img src="${urlVisual}" alt="Evidencia #${s.id}" loading="lazy" onerror="this.onerror=null; this.parentElement.innerHTML='<span class=\\'no-photo-badge\\'><i class=\\'fa-solid fa-camera-slash\\'></i></span>';">
                    <span class="photo-zoom-badge"><i class="fa-solid fa-magnifying-glass-plus"></i></span>
                </div>
            </td>
        ` : `
            <td style="text-align: center; width: 75px;">
                <span class="no-photo-badge" title="Sin foto adjunta" onclick="window.abrirVisorFoto('', '${escaparHTML(s.tipo_servicio)}', '${escaparHTML(s.nombre)}', '${escaparHTML(s.direccion)}', '')"><i class="fa-solid fa-camera-slash"></i></span>
            </td>
        `;

        const tieneGps = s.direccion && (s.direccion.includes("maps.google.com") || s.direccion.includes("GPS:"));
        let gpsBadgeHTML = '';
        let dirLimpia = s.direccion || 'Carmen de la Legua Reynoso';
        if (tieneGps) {
            const matchGps = s.direccion.match(/https:\/\/maps\.google\.com\S+/);
            if (matchGps) {
                gpsBadgeHTML = `<a href="${matchGps[0]}" target="_blank" rel="noopener noreferrer" class="badge-gps-table" style="display:inline-flex; align-items:center; gap:4px; padding:2px 7px; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.35); border-radius:12px; color:#10b981; font-size:11px; font-weight:600; text-decoration:none; margin-left:6px;" title="Ver coordenadas exactas en Google Maps"><i class="fa-solid fa-location-crosshairs"></i> GPS</a>`;
                dirLimpia = s.direccion.replace(/\|?\s*GPS:.*$/, '').trim();
            }
        }

        const ticketCodigo = s.ticket ? String(s.ticket).trim() : ("MCLR-2026-" + String(s.id).padStart(4, "0"));
        const idDiferente = s.id && String(s.id) !== ticketCodigo && !ticketCodigo.endsWith(String(s.id));
        tr.innerHTML = `
            <td style="white-space: nowrap;">
                <div style="display:inline-flex; align-items:center; gap:5px; padding:3px 8px; background:rgba(74, 222, 128, 0.12); border:1px solid rgba(74, 222, 128, 0.28); border-radius:6px;">
                    <i class="fa-solid fa-ticket" style="color:var(--green-bright); font-size:11px;"></i>
                    <strong style="color: var(--green-bright); font-family: monospace; font-size: 12.5px; letter-spacing: 0.5px;">${escaparHTML(ticketCodigo)}</strong>
                </div>
                ${idDiferente ? `<div style="font-size: 10.5px; color: var(--text-muted); margin-top: 2px; padding-left: 2px;">Ref. #${escaparHTML(s.id)}</div>` : ''}
            </td>
            <td style="white-space: nowrap; font-size: 12px; color: var(--text-muted);">${fechaFormateada}</td>
            <td style="white-space: nowrap;">${slaInfo.badgeHTML}</td>
            <td><span class="subgerencia-tag ${s.subgerencia}">${subInfo.nombre}</span></td>
            <td><strong style="color: var(--text-primary); font-size: 13px;">${escaparHTML(s.tipo_servicio)}</strong></td>
            ${photoCellHTML}
            <td><strong>${escaparHTML(s.nombre)}</strong></td>
            <td style="font-size: 12.5px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                <div style="display:flex; align-items:center;">
                    <span title="${escaparHTML(dirLimpia)}">${escaparHTML(dirLimpia)}</span>
                    ${gpsBadgeHTML}
                </div>
            </td>
            <td>
                ${s.contacto ? `
                    <div style="display:flex; align-items:center; gap:6px;">
                        <a href="tel:${s.contacto}" onclick="window.contactarVecinoLlamadaYWhatsapp(event, ${s.id})" title="Clic para llamar y enviar WhatsApp a ${escaparHTML(s.nombre || 'vecino')} según estado (${s.estado})" style="color: var(--accent-green); text-decoration: none; font-size: 12.5px; font-weight: 600; display:inline-flex; align-items:center; gap:4px; padding:3px 6px; border-radius:6px; background:rgba(52,211,153,0.08); transition:all 0.2s;">
                            <i class="fa-solid fa-phone"></i> ${escaparHTML(s.contacto)}
                        </a>
                        <a href="${window.generarUrlWhatsappSolicitud ? window.generarUrlWhatsappSolicitud(s) : '#'}" target="_blank" title="Enviar WhatsApp a ${escaparHTML(s.nombre || 'vecino')} según proceso actual (${s.estado})" style="background:#25D366; color:#ffffff; text-decoration:none; width:22px; height:22px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:11px; box-shadow:0 1px 4px rgba(37,211,102,0.3); transition:transform 0.15s;" onmouseover="this.style.transform='scale(1.15)'" onmouseout="this.style.transform='scale(1)'">
                            <i class="fa-brands fa-whatsapp"></i>
                        </a>
                    </div>
                ` : '<span style="color: var(--text-muted);">-</span>'}
            </td>
            <td>${cuadrillaSelectHTML}</td>
            <td><span class="status-badge ${classEstado}">${s.estado}</span></td>
            <td style="white-space: nowrap;">
                <div style="display: flex; gap: 6px; align-items: center;">
                    ${selectHTML}
                    <button class="btn-icon-table" title="Ver Ficha Técnica y Foto" onclick="window.verFichaTecnica(${s.id})">
                        <i class="fa-solid fa-file-invoice"></i>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });

    if (window.MotionController) {
        window.MotionController.animateTableRows(tbody);
    }
};

// Escapar HTML para seguridad
function escaparHTML(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ─── 2. VISOR DE FOTOS EN ALTA RESOLUCIÓN (LIGHTBOX) ───
window.abrirVisorFoto = function(urlFoto, titulo, vecino, direccion, urlOriginal) {
    const modal = document.getElementById('modal-visor-foto');
    const imgEl = document.getElementById('visor-foto-img');
    const loadingEl = document.getElementById('visor-foto-loading');
    const tituloEl = document.getElementById('visor-foto-titulo');
    const subtituloEl = document.getElementById('visor-foto-subtitulo');
    const vecinoEl = document.getElementById('visor-foto-vecino');
    const dirEl = document.getElementById('visor-foto-direccion');
    const btnDrive = document.getElementById('btn-visor-drive');
    const btnDescargar = document.getElementById('btn-visor-descargar');

    if (!modal || !imgEl) return;

    if (tituloEl) tituloEl.innerText = titulo || 'Evidencia Fotográfica';
    if (subtituloEl) subtituloEl.innerText = 'Registro de atención ciudadana - Carmen de la Legua';
    if (vecinoEl) vecinoEl.innerText = vecino || 'Vecino';
    if (dirEl) dirEl.innerText = direccion || 'Carmen de la Legua Reynoso';

    const targetVisual = (window.formatearUrlFoto ? window.formatearUrlFoto(urlFoto) : null) || urlFoto;
    const fileId = window.obtenerFileIdDrive ? window.obtenerFileIdDrive(urlFoto || urlOriginal) : null;

    if (loadingEl) loadingEl.style.display = 'block';
    imgEl.style.opacity = '0';
    imgEl.src = targetVisual;

    imgEl.onload = () => {
        if (loadingEl) loadingEl.style.display = 'none';
        imgEl.style.opacity = '1';
    };

    let intento = 0;
    imgEl.onerror = () => {
        intento++;
        if (intento === 1 && fileId) {
            imgEl.src = `/api/foto-proxy?id=${fileId}`;
        } else if (intento === 2 && fileId) {
            imgEl.src = `https://lh3.googleusercontent.com/d/${fileId}`;
        } else {
            if (loadingEl) loadingEl.style.display = 'none';
            imgEl.style.opacity = '1';
        }
    };

    const targetDriveUrl = (window.obtenerUrlOriginalFoto ? window.obtenerUrlOriginalFoto(urlOriginal || urlFoto) : null) || urlOriginal || urlFoto;
    if (btnDrive) {
        if (targetDriveUrl && targetDriveUrl.startsWith('http')) {
            btnDrive.href = targetDriveUrl;
            btnDrive.style.display = 'inline-flex';
        } else {
            btnDrive.style.display = 'none';
        }
    }

    if (btnDescargar) {
        btnDescargar.onclick = () => {
            const a = document.createElement('a');
            a.href = targetVisual || urlFoto;
            a.download = `Evidencia_${(titulo || 'GDA').replace(/\s+/g, '_')}_${Date.now()}.jpg`;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        };
    }

    if (window.MotionController) {
        window.MotionController.openModal(modal);
    } else {
        modal.classList.add('show');
    }
};

// ─── 3. FICHA TÉCNICA / ORDEN DE TRABAJO CON FOTO DE EVIDENCIA ───
window.verFichaTecnica = function(id) {
    const solicitud = (window.dataGlobalSolicitudes || []).find(s => s.id === id);
    if (!solicitud) return;

    const modalFicha = document.getElementById('modal-ficha-tecnica');
    const bodyFicha = document.getElementById('ficha-tecnica-body');
    if (!modalFicha || !bodyFicha) return;

    const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[solicitud.subgerencia]) || { nombre: 'GDA', color: '#4ade80' };
    const urlVisual = window.formatearUrlFoto ? window.formatearUrlFoto(solicitud.foto) : null;
    const urlOriginal = window.obtenerUrlOriginalFoto ? window.obtenerUrlOriginalFoto(solicitud.foto) : (urlVisual || '');

    const fechaObj = new Date(solicitud.fecha);
    const fechaFormateada = isNaN(fechaObj.getTime()) ? solicitud.fecha : fechaObj.toLocaleString('es-PE', {
        dateStyle: 'full', timeStyle: 'short'
    });

    let classEstado = 'pendiente';
    if (solicitud.estado === 'En Proceso') classEstado = 'proceso';
    if (solicitud.estado === 'Completado') classEstado = 'completado';

    const photoBlockHTML = urlVisual ? `
        <div style="margin-bottom: 20px;">
            <label style="font-size: 12px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-camera text-green"></i> Evidencia Fotográfica Adjunta
            </label>
            <div class="ficha-photo-container">
                <img src="${urlVisual}" alt="Evidencia #${solicitud.id}" class="ficha-photo-img" onclick="window.abrirVisorFoto('${urlVisual}', '${escaparHTML(solicitud.tipo_servicio)}', '${escaparHTML(solicitud.nombre)}', '${escaparHTML(solicitud.direccion)}', '${urlOriginal}')" style="cursor: pointer;" title="Clic para ampliar foto en alta resolución">
                <div class="ficha-photo-overlay">
                    <span><i class="fa-solid fa-magnifying-glass-plus"></i> Clic para ampliar imagen</span>
                    ${urlOriginal && urlOriginal.startsWith('http') ? `
                        <a href="${urlOriginal}" target="_blank" class="btn-open-drive">
                            <i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir en Google Drive
                        </a>
                    ` : ''}
                </div>
            </div>
        </div>
    ` : `
        <div style="margin-bottom: 20px; padding: 14px 18px; border-radius: 10px; background: rgba(255, 255, 255, 0.02); border: 1px dashed var(--border-color); display: flex; align-items: center; gap: 10px; color: var(--text-muted); font-size: 12.5px;">
            <i class="fa-solid fa-camera-slash" style="font-size: 18px;"></i>
            <span>No se adjuntó evidencia fotográfica en esta solicitud.</span>
        </div>
    `;

    const ticketFicha = solicitud.ticket || ('MCLR-2026-' + String(solicitud.id).padStart(4, '0'));
    bodyFicha.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--border-color);">
            <div>
                <span style="font-size: 11px; font-weight: 800; color: var(--green-bright); text-transform: uppercase; letter-spacing: 0.05em;">ORDEN DE TRABAJO MUNICIPAL</span>
                <h2 style="margin: 4px 0 0 0; font-size: 18px; color: var(--text-primary);">${escaparHTML(solicitud.tipo_servicio)}</h2>
                <div style="display:inline-flex; align-items:center; gap:6px; margin-top:6px; padding:3px 10px; background:rgba(74, 222, 128, 0.12); border:1px solid rgba(74, 222, 128, 0.3); border-radius:6px; font-family:monospace; font-weight:700; color:var(--green-bright); font-size:13px;">
                    <i class="fa-solid fa-ticket"></i> N° de Ticket: ${escaparHTML(ticketFicha)}
                </div>
            </div>
            <span class="status-badge ${classEstado}" style="font-size: 12px; padding: 6px 14px;">${solicitud.estado}</span>
        </div>

        ${photoBlockHTML}

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px;">
            <div style="background: var(--bg-main); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color);">
                <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 4px;">Vecino Solicitante</label>
                <div style="font-size: 13.5px; font-weight: 700; color: var(--text-primary);"><i class="fa-solid fa-user text-green" style="margin-right: 6px;"></i> ${escaparHTML(solicitud.nombre || 'Vecino')}</div>
                ${solicitud.contacto ? `
                    <div style="margin-top: 6px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <a href="tel:${solicitud.contacto}" onclick="window.contactarVecinoLlamadaYWhatsapp(event, ${solicitud.id})" title="Llamar y enviar mensaje de WhatsApp según estado" style="color: var(--accent-green); text-decoration: none; font-size: 12.5px; font-weight: 600; display:inline-flex; align-items:center; gap:5px; background:rgba(52,211,153,0.1); padding:4px 8px; border-radius:6px;">
                            <i class="fa-solid fa-phone"></i> ${escaparHTML(solicitud.contacto)}
                        </a>
                        <a href="${window.generarUrlWhatsappSolicitud ? window.generarUrlWhatsappSolicitud(solicitud) : '#'}" target="_blank" title="Enviar WhatsApp a ${escaparHTML(solicitud.nombre || 'vecino')} según proceso (${solicitud.estado})" style="background:#25D366; color:#ffffff; text-decoration:none; padding:4px 10px; font-size:11.5px; font-weight:600; border-radius:6px; display:inline-flex; align-items:center; gap:5px; box-shadow:0 1px 4px rgba(37,211,102,0.3);">
                            <i class="fa-brands fa-whatsapp"></i> WhatsApp (${solicitud.estado})
                        </a>
                    </div>
                ` : ''}
            </div>

            <div style="background: var(--bg-main); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color);">
                <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 4px;">Subgerencia Responsable</label>
                <div style="font-size: 13.5px; font-weight: 700; color: ${subInfo.color};"><i class="fa-solid ${subInfo.icono || 'fa-leaf'}" style="margin-right: 6px;"></i> ${subInfo.nombre}</div>
                <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;"><i class="fa-regular fa-clock" style="margin-right: 6px;"></i> ${fechaFormateada}</div>
            </div>
        </div>

        <div style="background: var(--bg-main); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color); margin-bottom: 16px;">
            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 4px;">Ubicación y Referencia Geográfica</label>
            <div style="font-size: 13px; font-weight: 600; color: var(--text-primary);"><i class="fa-solid fa-location-dot text-green" style="margin-right: 6px;"></i> ${escaparHTML(solicitud.direccion)}</div>
            ${solicitud.lat && solicitud.lng ? `<div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px; font-family: monospace;">Coordenadas GPS: Lat ${solicitud.lat.toFixed(5)} | Lng ${solicitud.lng.toFixed(5)}</div>` : ''}
        </div>

        <div style="background: var(--bg-main); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color); margin-bottom: 16px;">
            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; display: block; margin-bottom: 4px;">Detalle / Observaciones</label>
            <div style="font-size: 13px; color: var(--text-secondary); line-height: 1.5;">${escaparHTML(solicitud.detalle || 'Sin observaciones registradas')}</div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 10px; border-top: 1px solid var(--border-color);">
            <div style="display: flex; align-items: center; gap: 10px;">
                <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary);">Actualizar Estado:</label>
                <select class="action-select" onchange="cambiarEstadoSolicitud(${solicitud.id}, this.value); setTimeout(() => window.verFichaTecnica(${solicitud.id}), 300);" style="padding: 6px 12px; font-weight: 600;">
                    <option value="Pendiente" ${solicitud.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="En Proceso" ${solicitud.estado === 'En Proceso' ? 'selected' : ''}>En Cuadrilla (En Proceso)</option>
                    <option value="Completado" ${solicitud.estado === 'Completado' ? 'selected' : ''}>Atendido (Completado)</option>
                </select>
            </div>
            ${solicitud.lat && solicitud.lng ? `
                <button type="button" class="btn-secondary" style="font-size: 12px; padding: 6px 12px;" onclick="document.querySelector('[data-target=\\'view-ubicaciones\\']')?.click(); if(window.centrarMapaEnSolicitud) window.centrarMapaEnSolicitud(${solicitud.lat}, ${solicitud.lng}); document.getElementById('modal-ficha-tecnica')?.classList.remove('show');">
                    <i class="fa-solid fa-map-location-dot"></i> Ver en Mapa SIG
                </button>
            ` : ''}
        </div>
    `;

    if (window.MotionController) {
        window.MotionController.openModal(modalFicha);
    } else {
        modalFicha.classList.add('show');
    }
};

// ─── 4. CAMBIO DE ESTADO DE SOLICITUDES ───
window.cambiarEstadoSolicitud = async function(id, nuevoEstado) {
    try {
        const response = await fetch(window.API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, action: 'update_status', estado: nuevoEstado })
        });
        
        const idx = window.dataGlobalSolicitudes.findIndex(s => s.id === id);
        if (idx !== -1) {
            window.dataGlobalSolicitudes[idx].estado = nuevoEstado;
            mostrarNotificacionToast(`Solicitud #${id} actualizada a: ${nuevoEstado}`, 'success');
            window.actualizarDashboardCompleto();
        }
    } catch (ex) {
        console.warn('API local no respondió, actualizando en memoria:', ex);
        const idx = window.dataGlobalSolicitudes.findIndex(s => s.id === id);
        if (idx !== -1) {
            window.dataGlobalSolicitudes[idx].estado = nuevoEstado;
            mostrarNotificacionToast(`(Local) Solicitud #${id} cambiada a ${nuevoEstado}`, 'info');
            window.actualizarDashboardCompleto();
        }
    }
};

window.cambiarEstadoDesdeMapa = function(id, nuevoEstado) {
    window.cambiarEstadoSolicitud(id, nuevoEstado);
};

// Toast flotante
function mostrarNotificacionToast(msg, tipo = 'success') {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '24px';
    toast.style.right = '24px';
    toast.style.backgroundColor = tipo === 'success' ? 'var(--accent-green)' : (tipo === 'info' ? 'var(--accent-blue)' : 'var(--accent-red)');
    toast.style.color = 'white';
    toast.style.padding = '12px 20px';
    toast.style.borderRadius = '10px';
    toast.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)';
    toast.style.zIndex = '99999';
    toast.style.fontSize = '13.5px';
    toast.style.fontWeight = '600';
    toast.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
    toast.style.transform = 'translateY(60px)';
    toast.style.opacity = '0';
    
    toast.innerHTML = `<i class="fa-solid fa-bell" style="margin-right: 8px;"></i> ${msg}`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    }, 40);
    
    setTimeout(() => {
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 3200);
}

// ─── 5. APLICAR FILTROS COMBINADOS DE LA BANDEJA & CONTROL DE FOTOS ───
window.soloConFoto = false;
window.vistaGaleriaActiva = false;

window.aplicarFiltrosBandeja = function() {
    const searchInput = document.getElementById('search-input');
    const filterSub = document.getElementById('filter-subgerencia-dir');
    const filterEstado = document.getElementById('filter-estado-dir');
    const filterSector = document.getElementById('filter-sector-dir');
    const filterSla = document.getElementById('filter-sla-dir');
    const filterCuadrilla = document.getElementById('filter-cuadrilla-dir');

    const searchText = (searchInput ? searchInput.value : '').toLowerCase().trim();
    const subText = (filterSub ? filterSub.value : '').toUpperCase().trim();
    const estadoText = (filterEstado ? filterEstado.value : '').toLowerCase().trim();
    const sectorVal = (filterSector ? filterSector.value : '').toLowerCase().trim();
    const slaVal = (filterSla ? filterSla.value : '').toUpperCase().trim();
    const cuadrillaVal = (filterCuadrilla ? filterCuadrilla.value : '').trim();

    // Actualizar contadores de fotos en el encabezado y barra de herramientas
    const totalConFoto = (window.dataGlobalSolicitudes || []).filter(s => {
        const u = window.formatearUrlFoto ? window.formatearUrlFoto(s.foto, s.tipo_servicio, s.id, s.subgerencia) : null;
        return !!u;
    }).length;

    const b1 = document.getElementById('header-photo-count');
    const b2 = document.getElementById('btn-photos-count');
    const b3 = document.getElementById('menu-photo-badge');
    if (b1) b1.innerText = totalConFoto;
    if (b2) b2.innerText = totalConFoto;
    if (b3) b3.innerText = totalConFoto;

    const dataFiltrada = (window.dataGlobalSolicitudes || []).filter(s => {
        const textToMatch = `${s.id} ${s.ticket || ''} ${s.nombre} ${s.direccion} ${s.contacto} ${s.detalle} ${s.tipo_servicio} ${s.estado} ${s.subgerencia} ${s.cuadrilla || ''}`.toLowerCase();
        
        const matchSearch = searchText === '' || textToMatch.includes(searchText);
        const matchSub = subText === '' || s.subgerencia === subText;
        const matchEstado = estadoText === '' || s.estado.toLowerCase() === estadoText;
        const hasPhoto = window.formatearUrlFoto ? window.formatearUrlFoto(s.foto, s.tipo_servicio, s.id, s.subgerencia) : null;
        const matchFoto = !window.soloConFoto || !!hasPhoto;

        // Filtro por Sector
        let matchSector = true;
        if (sectorVal) {
            const dirNorm = (s.direccion || '').toLowerCase();
            const lat = parseFloat(s.lat) || 0;
            const lng = parseFloat(s.lng) || 0;

            if (sectorVal === 'sector-1') {
                matchSector = dirNorm.includes('faucett') || dirNorm.includes('mayo') || (lng < -77.089);
            } else if (sectorVal === 'sector-2') {
                matchSector = dirNorm.includes('duarez') || dirNorm.includes('chocano') || dirNorm.includes('setiembre') || (lat > -12.040);
            } else if (sectorVal === 'sector-3') {
                matchSector = dirNorm.includes('reynoso') || dirNorm.includes('panama') || dirNorm.includes('pazos') || dirNorm.includes('milagros') || (lat < -12.043);
            }
        }

        // Filtro por SLA (Semáforo)
        let matchSla = true;
        if (slaVal) {
            const slaInfo = window.calcularSLA(s.fecha, s.estado);
            matchSla = (slaInfo.nivel === slaVal);
        }

        // Filtro por Cuadrilla
        let matchCuadrilla = true;
        if (cuadrillaVal) {
            const cuadrillaItem = s.cuadrilla || 'Sin Asignar';
            if (cuadrillaVal === 'SIN_ASIGNAR') {
                matchCuadrilla = (cuadrillaItem === 'Sin Asignar');
            } else {
                matchCuadrilla = (cuadrillaItem.toLowerCase() === cuadrillaVal.toLowerCase());
            }
        }

        return matchSearch && matchSub && matchEstado && matchFoto && matchSector && matchSla && matchCuadrilla;
    });

    window.renderizarTabla(dataFiltrada);
    window.renderizarGaleria(dataFiltrada);
};

// ─── RENDERIZAR VISTA DE GALERÍA DE FOTOS EVIDENCIA ───
window.renderizarGaleria = function(solicitudes) {
    const galeria = document.getElementById('galeria-solicitudes');
    if (!galeria) return;

    galeria.innerHTML = '';
    if (!solicitudes || solicitudes.length === 0) {
        galeria.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);"><i class="fa-solid fa-camera-slash" style="font-size: 36px; color: var(--text-muted); margin-bottom: 12px; display: block;"></i>No hay solicitudes con los filtros aplicados para la galería.</div>';
        return;
    }

    solicitudes.forEach(s => {
        const urlVisual = window.formatearUrlFoto ? window.formatearUrlFoto(s.foto, s.tipo_servicio, s.id, s.subgerencia) : null;
        const urlOriginal = window.obtenerUrlOriginalFoto ? window.obtenerUrlOriginalFoto(s.foto, s.tipo_servicio, s.id) : (urlVisual || '');
        const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[s.subgerencia]) || { nombre: 'GDA' };

        const card = document.createElement('div');
        card.className = 'gallery-card';
        card.innerHTML = `
            <div class="gallery-card-img" onclick="window.abrirVisorFoto('${urlVisual || ''}', '${escaparHTML(s.tipo_servicio)}', '${escaparHTML(s.nombre)}', '${escaparHTML(s.direccion)}', '${urlOriginal}')">
                ${urlVisual ? `
                    <img src="${urlVisual}" alt="Evidencia #${s.id}" loading="lazy" onerror="this.onerror=null; this.parentElement.innerHTML='<div style=\\'display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);font-size:32px;\\'><i class=\\'fa-solid fa-leaf\\'></i></div>';">
                ` : `
                    <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:var(--text-muted); gap:8px;">
                        <i class="fa-solid fa-camera-retro" style="font-size:32px; opacity:0.6;"></i>
                        <span style="font-size:11px;">Sin evidencia cargada</span>
                    </div>
                `}
                <span class="gallery-card-badge status-badge ${s.estado === 'En Proceso' ? 'proceso' : (s.estado === 'Completado' ? 'completado' : 'pendiente')}">${s.estado}</span>
            </div>
            <div class="gallery-card-body">
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span style="font-size: 11px; font-weight: 800; color: var(--green-mint);">#${s.id}</span>
                        <span class="subgerencia-tag ${s.subgerencia}">${subInfo.nombre}</span>
                    </div>
                    <h4 class="gallery-card-title">${escaparHTML(s.tipo_servicio)}</h4>
                    <p class="gallery-card-info">
                        <i class="fa-solid fa-user" style="color: var(--green-mint); margin-right: 4px;"></i> <strong>${escaparHTML(s.nombre)}</strong><br>
                        <i class="fa-solid fa-location-dot" style="color: var(--status-warning); margin-right: 4px;"></i> ${escaparHTML(s.direccion)}
                    </p>
                </div>
                <div style="display: flex; gap: 8px; align-items: center; margin-top: 10px;">
                    ${urlVisual ? `
                        <button class="btn-primary" style="flex: 1; padding: 7px 12px; font-size: 11.5px;" onclick="window.abrirVisorFoto('${urlVisual}', '${escaparHTML(s.tipo_servicio)}', '${escaparHTML(s.nombre)}', '${escaparHTML(s.direccion)}', '${urlOriginal}')">
                            <i class="fa-solid fa-expand"></i> Ver Evidencia
                        </button>
                    ` : `
                        <button class="btn-secondary" style="flex: 1; padding: 7px 12px; font-size: 11.5px;" onclick="window.verFichaTecnica(${s.id})">
                            <i class="fa-solid fa-file-invoice"></i> Ver Ficha
                        </button>
                    `}
                    <button class="btn-icon-table" title="Ver detalles y editar" onclick="window.verFichaTecnica(${s.id})">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </div>
            </div>
        `;
        galeria.appendChild(card);
    });

    if (window.MotionController && window.Motion && window.Motion.animate) {
        window.Motion.animate(
            '.gallery-card',
            { opacity: [0, 1], y: [16, 0] },
            { delay: window.Motion.stagger(0.04), duration: 0.35, easing: 'ease-out' }
        );
    }
};

window.toggleGaleriaFotos = function() {
    window.vistaGaleriaActiva = !window.vistaGaleriaActiva;
    const tablaWrapper = document.getElementById('wrapper-tabla-solicitudes');
    const galeriaWrapper = document.getElementById('galeria-solicitudes');
    const btnTexto = document.getElementById('gallery-btn-text');

    if (window.vistaGaleriaActiva) {
        if (tablaWrapper) tablaWrapper.style.display = 'none';
        if (galeriaWrapper) galeriaWrapper.style.display = 'grid';
        if (btnTexto) btnTexto.innerText = 'Vista de Tabla';
    } else {
        if (tablaWrapper) tablaWrapper.style.display = 'block';
        if (galeriaWrapper) galeriaWrapper.style.display = 'none';
        if (btnTexto) btnTexto.innerText = 'Galería de Fotos';
    }
    window.aplicarFiltrosBandeja();
};

window.filtrarSoloFotos = function() {
    window.soloConFoto = !window.soloConFoto;
    actualizarEstilosBotonFoto();
    window.aplicarFiltrosBandeja();
};

// ─── OPCIONES DEL ENCABEZADO DE FOTOS ───
window.setFiltroFoto = function(modo) {
    if (modo === 'todas') {
        window.soloConFoto = false;
    } else if (modo === 'con_foto') {
        window.soloConFoto = true;
    }
    actualizarEstilosBotonFoto();
    window.cerrarMenuFotoHeader();
    window.aplicarFiltrosBandeja();
};

window.toggleFotosDemostracion = function() {
    window.modoFotosDemostracion = !window.modoFotosDemostracion;
    localStorage.setItem('gda_modo_fotos_demo', window.modoFotosDemostracion ? 'true' : 'false');
    
    const txt = document.getElementById('text-toggle-demo-photos');
    if (txt) {
        txt.innerText = window.modoFotosDemostracion ? 'Ocultar Fotos en Registros Vacíos' : 'Mostrar Fotos en Todos los Registros';
    }
    window.cerrarMenuFotoHeader();
    window.aplicarFiltrosBandeja();
};

window.toggleFotoHeaderMenu = function(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('photo-header-menu');
    if (menu) {
        menu.classList.toggle('show');
    }
};

window.cerrarMenuFotoHeader = function() {
    const menu = document.getElementById('photo-header-menu');
    if (menu) {
        menu.classList.remove('show');
    }
};

function actualizarEstilosBotonFoto() {
    const btnSoloFoto = document.getElementById('btn-filter-photos-only');
    const btnHeaderFoto = document.getElementById('btn-header-foto-menu');

    if (window.soloConFoto) {
        btnSoloFoto?.classList.add('active');
        btnSoloFoto?.style.setProperty('background', 'var(--green-emerald)', 'important');
        btnSoloFoto?.style.setProperty('color', '#022c22', 'important');
        btnHeaderFoto?.classList.add('active');
    } else {
        btnSoloFoto?.classList.remove('active');
        btnSoloFoto?.style.removeProperty('background');
        btnSoloFoto?.style.removeProperty('color');
        btnHeaderFoto?.classList.remove('active');
    }
}

// ─── 6. EVENTOS Y MODALES ───
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.addEventListener('input', window.aplicarFiltrosBandeja);
    
    document.getElementById('filter-subgerencia-dir')?.addEventListener('change', window.aplicarFiltrosBandeja);
    document.getElementById('filter-estado-dir')?.addEventListener('change', window.aplicarFiltrosBandeja);
    document.getElementById('filter-sector-dir')?.addEventListener('change', window.aplicarFiltrosBandeja);
    document.getElementById('filter-sla-dir')?.addEventListener('change', window.aplicarFiltrosBandeja);
    document.getElementById('filter-cuadrilla-dir')?.addEventListener('change', window.aplicarFiltrosBandeja);

    // Botones de fotos y galería
    document.getElementById('btn-toggle-gallery')?.addEventListener('click', window.toggleGaleriaFotos);
    document.getElementById('btn-filter-photos-only')?.addEventListener('click', window.filtrarSoloFotos);
    document.getElementById('btn-header-foto-menu')?.addEventListener('click', window.toggleFotoHeaderMenu);
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.photo-header-dropdown-container')) {
            window.cerrarMenuFotoHeader();
        }
    });
    // Modal Nueva Solicitud
    const modalNueva = document.getElementById('modal-nueva-solicitud');
    const selectSub = document.getElementById('modal-subgerencia');
    const selectServ = document.getElementById('modal-servicio');
    const fotoFileInput = document.getElementById('modal-foto-file');
    const fotoBase64Input = document.getElementById('modal-foto-base64');

    if (fotoFileInput && fotoBase64Input) {
        fotoFileInput.addEventListener('change', async function(e) {
            const file = e.target.files[0];
            if (file) {
                if (window.ImageCompressor) {
                    try {
                        const result = await window.ImageCompressor.compress(file);
                        fotoBase64Input.value = result.base64;
                    } catch (err) {
                        const reader = new FileReader();
                        reader.onload = evt => { fotoBase64Input.value = evt.target.result; };
                        reader.readAsDataURL(file);
                    }
                } else {
                    const reader = new FileReader();
                    reader.onload = evt => { fotoBase64Input.value = evt.target.result; };
                    reader.readAsDataURL(file);
                }
            } else {
                fotoBase64Input.value = '';
            }
        });
    }

    function poblarServiciosModal() {
        if (!selectSub || !selectServ) return;
        const sub = selectSub.value;
        const info = window.CATALOGO_SUBGERENCIAS[sub];
        selectServ.innerHTML = '';
        if (info && info.servicios) {
            info.servicios.forEach(serv => {
                const opt = document.createElement('option');
                opt.value = serv;
                opt.innerText = serv;
                selectServ.appendChild(opt);
            });
        }
    }

    if (selectSub) {
        selectSub.addEventListener('change', poblarServiciosModal);
        poblarServiciosModal();
    }

    // Abrir Modal Nueva Solicitud
    function abrirModalNueva() {
        if (modalNueva) {
            if (window.MotionController) {
                window.MotionController.openModal(modalNueva);
            } else {
                modalNueva.classList.add('show');
            }
            poblarServiciosModal();
        }
    }

    document.getElementById('btn-nueva-solicitud-header')?.addEventListener('click', abrirModalNueva);
    document.getElementById('btn-nueva-solicitud-tabla')?.addEventListener('click', abrirModalNueva);

    // Cerrar Modal Nueva
    const cerrarModalNueva = () => {
        if (window.MotionController) {
            window.MotionController.closeModal(modalNueva);
        } else {
            modalNueva.classList.remove('show');
        }
    };
    document.getElementById('btn-close-modal-nueva')?.addEventListener('click', cerrarModalNueva);
    document.getElementById('btn-cancel-modal-nueva')?.addEventListener('click', cerrarModalNueva);

    // Guardar Nueva Solicitud
    document.getElementById('form-nueva-solicitud')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const subgerencia = document.getElementById('modal-subgerencia').value;
        const tipo_servicio = document.getElementById('modal-servicio').value;
        const nombre = document.getElementById('modal-vecino').value.trim();
        const contacto = document.getElementById('modal-contacto').value.trim();
        const direccion = document.getElementById('modal-direccion').value.trim();
        const detalle = document.getElementById('modal-detalle').value.trim();
        const foto = fotoBase64Input ? fotoBase64Input.value : '';

        const coords = window.georreferenciarDireccion ? window.georreferenciarDireccion(direccion) : { lat: -12.0418, lng: -77.0862 };

        const nueva = {
            id: window.dataGlobalSolicitudes.length > 0 ? Math.max(...window.dataGlobalSolicitudes.map(s => s.id)) + 1 : 1,
            fecha: new Date().toISOString(),
            subgerencia: subgerencia,
            tipo_servicio: tipo_servicio,
            nombre: nombre,
            contacto: contacto,
            direccion: direccion,
            foto: foto || 'Sin foto',
            detalle: detalle || 'Solicitud manual registrada en ventanilla/central',
            lat: coords.lat,
            lng: coords.lng,
            estado: 'Pendiente'
        };

        // Guardar vía API
        try {
            await fetch(window.API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nueva)
            });
        } catch (ex) {
            console.warn('API local no disponible, guardando en memoria local.');
        }

        window.dataGlobalSolicitudes.unshift(nueva);
        cerrarModalNueva();
        this.reset();
        if (fotoBase64Input) fotoBase64Input.value = '';
        
        mostrarNotificacionToast(`Nueva solicitud #${nueva.id} despachada a ${tipo_servicio}`, 'success');
        window.actualizarDashboardCompleto();
    });

    // Modal Ficha Técnica - Cerrar e Imprimir
    const modalFicha = document.getElementById('modal-ficha-tecnica');
    const cerrarModalFicha = () => {
        if (modalFicha) {
            if (window.MotionController) window.MotionController.closeModal(modalFicha);
            else modalFicha.classList.remove('show');
        }
    };
    document.getElementById('btn-close-modal-ficha')?.addEventListener('click', cerrarModalFicha);
    document.getElementById('btn-cerrar-ficha')?.addEventListener('click', cerrarModalFicha);
    
    document.getElementById('btn-imprimir-ficha')?.addEventListener('click', () => {
        window.print();
    });

    // Modal Visor de Foto - Cerrar
    const modalVisor = document.getElementById('modal-visor-foto');
    const cerrarModalVisor = () => {
        if (modalVisor) {
            if (window.MotionController) window.MotionController.closeModal(modalVisor);
            else modalVisor.classList.remove('show');
        }
    };
    document.getElementById('btn-close-modal-visor')?.addEventListener('click', cerrarModalVisor);
    modalVisor?.addEventListener('click', function(e) {
        if (e.target === modalVisor) {
            cerrarModalVisor();
        }
    });

    // Cerrar modales con Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            cerrarModalVisor();
            cerrarModalFicha();
            cerrarModalNueva();
        }
    });

    // Exportar CSV/Excel mediante Web Worker (Zero UI Freeze - Control 6 del Blueprint)
    const btnExportCsv = document.getElementById('btn-export-csv');
    const btnExportQuick = document.getElementById('btn-export-quick');

    function ejecutarExportacionWorker() {
        if (!window.dataGlobalSolicitudes || window.dataGlobalSolicitudes.length === 0) {
            mostrarNotificacionToast('No hay datos disponibles para exportar', 'warning');
            return;
        }

        const filename = `Reporte_GDA_Carmen_de_la_Legua_${new Date().toISOString().slice(0, 10)}.csv`;

        if (window.Worker) {
            const worker = new Worker('js/workers/excelWorker.js');
            worker.postMessage({
                action: 'export_csv',
                data: window.dataGlobalSolicitudes,
                filename: filename
            });

            worker.onmessage = function(e) {
                if (e.data.ok && e.data.buffer) {
                    const blob = new Blob([e.data.buffer], { type: 'text/csv;charset=utf-8;' });
                    const downloadLink = document.createElement('a');
                    downloadLink.download = e.data.filename;
                    downloadLink.href = window.URL.createObjectURL(blob);
                    downloadLink.click();
                    setTimeout(() => window.URL.revokeObjectURL(downloadLink.href), 1000);
                    mostrarNotificacionToast(`Exportados ${e.data.count} registros exitosamente`, 'success');
                } else {
                    mostrarNotificacionToast('Error al exportar datos: ' + (e.data.error || 'Desconocido'), 'danger');
                }
                worker.terminate();
            };

            worker.onerror = function(err) {
                console.warn('Worker falló, usando exportación síncrona de respaldo:', err);
                fallbackExportSync(filename);
                worker.terminate();
            };
        } else {
            fallbackExportSync(filename);
        }
    }

    function fallbackExportSync(filename) {
        let csv = [];
        csv.push('ID;Fecha;Subgerencia;Servicio;Vecino;Dirección;Contacto;Foto;Detalle;Estado');
        window.dataGlobalSolicitudes.forEach(s => {
            const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[s.subgerencia]) || { nombre: s.subgerencia };
            const fila = [
                s.id,
                s.fecha,
                `"${subInfo.nombre.replace(/"/g, '""')}"`,
                `"${s.tipo_servicio.replace(/"/g, '""')}"`,
                `"${s.nombre.replace(/"/g, '""')}"`,
                `"${s.direccion.replace(/"/g, '""')}"`,
                s.contacto,
                `"${(s.foto || 'Sin foto').replace(/"/g, '""')}"`,
                `"${(s.detalle || '').replace(/"/g, '""')}"`,
                s.estado
            ];
            csv.push(fila.join(';'));
        });

        const csvFile = new Blob(['\uFEFF' + csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const downloadLink = document.createElement('a');
        downloadLink.download = filename;
        downloadLink.href = window.URL.createObjectURL(csvFile);
        downloadLink.click();
        mostrarNotificacionToast('Exportación completada', 'success');
    }

    if (btnExportCsv) btnExportCsv.addEventListener('click', ejecutarExportacionWorker);
    if (btnExportQuick) btnExportQuick.addEventListener('click', ejecutarExportacionWorker);

    // ─── 7. GENERACIÓN DE INFORME EJECUTIVO EN PDF PARA ALCALDÍA / GERENCIA ───
    const modalInforme = document.getElementById('modal-informe-ejecutivo');
    const btnExportPdf = document.getElementById('btn-export-pdf');
    const btnImprimirInforme = document.getElementById('btn-imprimir-informe');
    const btnCerrarModalInforme = document.getElementById('btn-cerrar-modal-informe');

    window.abrirInformeEjecutivoModal = function() {
        const contenedor = document.getElementById('informe-ejecutivo-imprimible');
        if (!contenedor) return;

        const solicitudes = window.dataGlobalSolicitudes || [];
        const total = solicitudes.length;
        
        let pendientes = 0;
        let enProceso = 0;
        let completados = 0;

        let slaOptimo = 0;
        let slaAlerta = 0;
        let slaVencido = 0;
        let slaCumplido = 0;

        const cuadrillasCount = {
            'Cuadrilla 1 Limpieza Norte': 0,
            'Cuadrilla 2 Limpieza Reynoso/Sur': 0,
            'Cuadrilla 3 Poda y Jardines': 0,
            'Inspector Fiscalización': 0,
            'Equipo Serenazgo': 0,
            'Sin Asignar': 0
        };

        const sectoresCount = {
            'Sector 1 (Av. Faucett)': 0,
            'Sector 2 (Av. Morales Duárez)': 0,
            'Sector 3 (Villa Sr. de los Milagros / Reynoso)': 0
        };

        const ticketsCriticosVencidos = [];

        solicitudes.forEach(s => {
            if (s.estado === 'Pendiente') pendientes++;
            else if (s.estado === 'En Proceso') enProceso++;
            else if (s.estado === 'Completado') completados++;

            const sla = window.calcularSLA ? window.calcularSLA(s.fecha, s.estado) : { nivel: 'OPTIMO', horas: 0 };
            if (sla.nivel === 'CUMPLIDO') slaCumplido++;
            else if (sla.nivel === 'OPTIMO') slaOptimo++;
            else if (sla.nivel === 'ALERTA') slaAlerta++;
            else if (sla.nivel === 'VENCIDO') {
                slaVencido++;
                ticketsCriticosVencidos.push({ ...s, horasSLA: sla.horas });
            }

            const c = s.cuadrilla || 'Sin Asignar';
            if (cuadrillasCount[c] !== undefined) cuadrillasCount[c]++;
            else cuadrillasCount['Sin Asignar']++;

            const dirNorm = (s.direccion || '').toLowerCase();
            const lat = parseFloat(s.lat) || 0;
            const lng = parseFloat(s.lng) || 0;
            if (dirNorm.includes('faucett') || dirNorm.includes('mayo') || (lng < -77.089)) {
                sectoresCount['Sector 1 (Av. Faucett)']++;
            } else if (dirNorm.includes('duarez') || dirNorm.includes('chocano') || (lat > -12.040)) {
                sectoresCount['Sector 2 (Av. Morales Duárez)']++;
            } else {
                sectoresCount['Sector 3 (Villa Sr. de los Milagros / Reynoso)']++;
            }
        });

        const tasaResolucion = total > 0 ? ((completados / total) * 100).toFixed(1) : '100';
        const tasaCumplimientoSLA = total > 0 ? (((total - slaVencido) / total) * 100).toFixed(1) : '100';
        const pctOptimo = total > 0 ? ((slaOptimo / total) * 100).toFixed(1) : '0';
        const pctAlerta = total > 0 ? ((slaAlerta / total) * 100).toFixed(1) : '0';
        const pctVencido = total > 0 ? ((slaVencido / total) * 100).toFixed(1) : '0';

        const fechaHoy = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
        const horaHoy = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const codInforme = `INF-ALC-MCLR-2026-${String(Math.floor(100 + Math.random() * 900))}`;
        const hashVerificador = `MCLR-SEC-SHA256-${Date.now().toString(16).toUpperCase()}`;

        let filasCriticasHTML = '';
        if (ticketsCriticosVencidos.length === 0) {
            filasCriticasHTML = `<tr><td colspan="6" style="text-align:center; padding:14px; color:#059669; font-weight:700; background:rgba(16,185,129,0.06);"><i class="fa-solid fa-circle-check"></i> Cumplimiento Ejemplar: 100% de las atenciones dentro del plazo reglamentario (&lt;24 horas).</td></tr>`;
        } else {
            ticketsCriticosVencidos.slice(0, 10).forEach(tc => {
                const tickCod = tc.ticket || ('MCLR-2026-' + String(tc.id).padStart(4, '0'));
                filasCriticasHTML += `
                    <tr>
                        <td style="font-family:monospace; font-weight:700; color:#dc2626;">#${escaparHTML(tickCod)}</td>
                        <td>${escaparHTML(tc.tipo_servicio)}</td>
                        <td>${escaparHTML(tc.direccion || 'Carmen de la Legua')}</td>
                        <td>${escaparHTML(tc.nombre)}</td>
                        <td><span style="display:inline-block; padding:3px 7px; border-radius:4px; background:#fee2e2; color:#b91c1c; font-weight:700; font-size:10px;">${tc.horasSLA.toFixed(0)}h Vencido</span></td>
                        <td><strong>${escaparHTML(tc.cuadrilla || 'Sin Asignar')}</strong></td>
                    </tr>
                `;
            });
        }

        contenedor.innerHTML = `
            <div class="informe-a4-page">
                <!-- Cintillo Oficial Tricolor Municipal -->
                <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #047857 0%, #10b981 35%, #f59e0b 65%, #dc2626 100%); margin-bottom: 14px; border-radius: 3px;"></div>

                <!-- Encabezado Membretado Oficial de Alta Jerarquía -->
                <div class="informe-header-grid" style="border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 16px;">
                    <div class="informe-escudo-wrapper" style="display: flex; align-items: center; gap: 14px;">
                        <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Escudo_de_Carmen_de_la_Legua-Reynoso.png/300px-Escudo_de_Carmen_de_la_Legua-Reynoso.png" alt="Escudo Carmen de la Legua" style="height: 55px; width: auto; object-fit: contain;" onerror="this.onerror=null; this.src='https://cdn-icons-png.flaticon.com/512/921/921490.png';">
                        <div class="informe-titulo-muni">
                            <h2 style="font-size: 15px; color: #064e3b; margin: 0; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Municipalidad Distrital de Carmen de la Legua - Reynoso</h2>
                            <p style="font-size: 11px; color: #047857; margin: 2px 0 0; font-weight: 700; text-transform: uppercase;">Gerencia de Desarrollo Ambiental • Centro de Comando y Despacho Operativo</p>
                            <span style="font-size: 9.5px; color: #64748b; display: block; margin-top: 1px;">Sede Central: Av. Elmer Faucett N° 1600 • Callao, Perú</span>
                        </div>
                    </div>
                    <div class="informe-meta-box" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; text-align: right; min-width: 200px;">
                        <div style="font-weight: 800; color: #047857; font-size: 12px; letter-spacing: 0.5px;">${codInforme}</div>
                        <div style="font-size: 10px; color: #475569; margin-top: 2px;"><i class="fa-regular fa-calendar"></i> ${fechaHoy}</div>
                        <div style="font-size: 10px; color: #475569;"><i class="fa-regular fa-clock"></i> Hora de Cierre: ${horaHoy}</div>
                        <div style="margin-top: 4px; padding-top: 4px; border-top: 1px dashed #cbd5e1; font-size: 10px; font-weight: 700; color: #0f172a;">Destino: <strong>Alcaldía y Gerencia Municipal</strong></div>
                    </div>
                </div>

                <!-- Título del Documento -->
                <div style="text-align: center; margin-bottom: 18px;">
                    <div style="display: inline-block; padding: 3px 12px; background: rgba(4,120,87,0.1); border: 1px solid rgba(4,120,87,0.3); border-radius: 20px; font-size: 10px; font-weight: 800; color: #047857; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Documento Técnico Oficial de Gestión</div>
                    <h3 style="margin: 0; font-size: 16px; text-transform: uppercase; color: #0f172a; font-weight: 900; letter-spacing: 0.5px;">Dossier Ejecutivo: Operatividad de Cuadrillas, Demanda y Control SLA</h3>
                    <p style="margin: 3px 0 0; font-size: 11px; color: #64748b;">Consolidado de solicitudes vecinales, cumplimiento de plazos legales y capacidad de respuesta distrital</p>
                </div>

                <!-- Cuadrícula de KPIs Ejecutivos Principales -->
                <div class="informe-kpi-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
                    <div class="informe-kpi-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid #0f766e; padding: 10px; border-radius: 8px; text-align: center;">
                        <h4 style="margin: 0; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total Solicitudes</h4>
                        <div class="kpi-num" style="font-size: 24px; font-weight: 900; color: #0f172a; margin: 4px 0 2px;">${total}</div>
                        <div class="kpi-sub" style="font-size: 10px; font-weight: 600; color: #0f766e;">100% Auditadas</div>
                    </div>
                    <div class="informe-kpi-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid #10b981; padding: 10px; border-radius: 8px; text-align: center;">
                        <h4 style="margin: 0; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Atendidas / Resueltas</h4>
                        <div class="kpi-num" style="font-size: 24px; font-weight: 900; color: #059669; margin: 4px 0 2px;">${completados}</div>
                        <div class="kpi-sub" style="font-size: 10px; font-weight: 700; color: #059669;">${tasaResolucion}% Efectividad</div>
                    </div>
                    <div class="informe-kpi-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid #0284c7; padding: 10px; border-radius: 8px; text-align: center;">
                        <h4 style="margin: 0; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Cumplimiento SLA</h4>
                        <div class="kpi-num" style="font-size: 24px; font-weight: 900; color: #0284c7; margin: 4px 0 2px;">${tasaCumplimientoSLA}%</div>
                        <div class="kpi-sub" style="font-size: 10px; font-weight: 700; color: #0284c7;">Dentro del Plazo</div>
                    </div>
                    <div class="informe-kpi-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid #dc2626; padding: 10px; border-radius: 8px; text-align: center;">
                        <h4 style="margin: 0; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700;">Vencidas (&gt;24h)</h4>
                        <div class="kpi-num" style="font-size: 24px; font-weight: 900; color: ${slaVencido > 0 ? '#dc2626' : '#059669'}; margin: 4px 0 2px;">${slaVencido}</div>
                        <div class="kpi-sub" style="font-size: 10px; font-weight: 700; color: ${slaVencido > 0 ? '#dc2626' : '#059669'};">${slaVencido > 0 ? 'Prioridad Alta' : 'Sin Demoras'}</div>
                    </div>
                </div>

                <!-- Barra Visual de Distribución de SLA (Semáforo Dinámico) -->
                <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; margin-bottom: 18px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span style="font-size: 11px; font-weight: 800; color: #1e293b; text-transform: uppercase;"><i class="fa-solid fa-traffic-light"></i> Distribución del Semáforo de Tiempos de Respuesta (SLA)</span>
                        <span style="font-size: 10px; color: #64748b;">Estándar GDA: Meta &lt;12 Horas</span>
                    </div>
                    <div style="display: flex; height: 16px; border-radius: 6px; overflow: hidden; background: #e2e8f0; border: 1px solid #cbd5e1;">
                        <div style="width: ${pctOptimo}%; background: #10b981;" title="Óptimo (&lt;12h): ${pctOptimo}%"></div>
                        <div style="width: ${pctAlerta}%; background: #f59e0b;" title="En Alerta (12-24h): ${pctAlerta}%"></div>
                        <div style="width: ${pctVencido}%; background: #ef4444;" title="Vencido (&gt;24h): ${pctVencido}%"></div>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; margin-top: 5px;">
                        <span style="color: #047857;">🟢 Óptimo (&lt;12h): ${slaOptimo} (${pctOptimo}%)</span>
                        <span style="color: #b45309;">🟡 Alerta (12-24h): ${slaAlerta} (${pctAlerta}%)</span>
                        <span style="color: #b91c1c;">🔴 Vencido (&gt;24h): ${slaVencido} (${pctVencido}%)</span>
                    </div>
                </div>

                <!-- Sección 1: Sectorización y Demanda por Cuadrantes -->
                <div style="margin-bottom: 16px;">
                    <h4 style="margin: 0 0 8px; font-size: 12px; color: #047857; text-transform: uppercase; font-weight: 800; border-bottom: 1.5px solid #047857; padding-bottom: 3px;">
                        <i class="fa-solid fa-map-location-dot"></i> 1. Sectorización y Distribución Geoespacial
                    </h4>
                    <table class="informe-table-print">
                        <thead>
                            <tr>
                                <th>Sector / Cuadrante Territorial</th>
                                <th style="text-align: center;">Solicitudes</th>
                                <th style="text-align: center;">Participación</th>
                                <th style="text-align: right;">Estatus Operativo</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>Sector 1</strong> (Av. Elmer Faucett / Zona Industrial)</td>
                                <td style="text-align: center; font-weight: 700;">${sectoresCount['Sector 1 (Av. Faucett)']}</td>
                                <td style="text-align: center; font-weight: 700;">${total > 0 ? ((sectoresCount['Sector 1 (Av. Faucett)'] / total) * 100).toFixed(1) : 0}%</td>
                                <td style="text-align: right; color: #059669; font-weight: 600;">● Cuadrilla 1 Asignada</td>
                            </tr>
                            <tr>
                                <td><strong>Sector 2</strong> (Av. Morales Duárez / Casanave / 1ro de Setiembre)</td>
                                <td style="text-align: center; font-weight: 700;">${sectoresCount['Sector 2 (Av. Morales Duárez)']}</td>
                                <td style="text-align: center; font-weight: 700;">${total > 0 ? ((sectoresCount['Sector 2 (Av. Morales Duárez)'] / total) * 100).toFixed(1) : 0}%</td>
                                <td style="text-align: right; color: #059669; font-weight: 600;">● Cuadrilla 2 Asignada</td>
                            </tr>
                            <tr>
                                <td><strong>Sector 3</strong> (Villa Señor de los Milagros / Reynoso / López Pazos)</td>
                                <td style="text-align: center; font-weight: 700;">${sectoresCount['Sector 3 (Villa Sr. de los Milagros / Reynoso)']}</td>
                                <td style="text-align: center; font-weight: 700;">${total > 0 ? ((sectoresCount['Sector 3 (Villa Sr. de los Milagros / Reynoso)'] / total) * 100).toFixed(1) : 0}%</td>
                                <td style="text-align: right; color: #059669; font-weight: 600;">● Cuadrilla 3 / Poda Activa</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Sección 2: Despacho de Cuadrillas Operativas -->
                <div style="margin-bottom: 16px;">
                    <h4 style="margin: 0 0 8px; font-size: 12px; color: #047857; text-transform: uppercase; font-weight: 800; border-bottom: 1.5px solid #047857; padding-bottom: 3px;">
                        <i class="fa-solid fa-truck"></i> 2. Capacidad y Despacho de Cuadrillas Operativas
                    </h4>
                    <table class="informe-table-print">
                        <thead>
                            <tr>
                                <th>Unidad Operativa o Inspector</th>
                                <th style="text-align: center;">Carga Asignada</th>
                                <th style="text-align: center;">Turno / Cobertura</th>
                                <th style="text-align: right;">Condición de Despacho</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>🧹 Cuadrilla 1 Limpieza Norte</td>
                                <td style="text-align: center; font-weight: 700;">${cuadrillasCount['Cuadrilla 1 Limpieza Norte']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">06:00 - 14:00 hrs</td>
                                <td style="text-align: right;"><span style="color: #059669; font-weight: 700;">● Operativo en Ruta</span></td>
                            </tr>
                            <tr>
                                <td>🚛 Cuadrilla 2 Limpieza Reynoso/Sur</td>
                                <td style="text-align: center; font-weight: 700;">${cuadrillasCount['Cuadrilla 2 Limpieza Reynoso/Sur']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">14:00 - 22:00 hrs</td>
                                <td style="text-align: right;"><span style="color: #059669; font-weight: 700;">● Operativo en Ruta</span></td>
                            </tr>
                            <tr>
                                <td>🌿 Cuadrilla 3 Poda y Áreas Verdes</td>
                                <td style="text-align: center; font-weight: 700;">${cuadrillasCount['Cuadrilla 3 Poda y Jardines']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">07:00 - 15:00 hrs</td>
                                <td style="text-align: right;"><span style="color: #059669; font-weight: 700;">● Operativo en Parques</span></td>
                            </tr>
                            <tr>
                                <td>⚖️ Inspector Fiscalización Ambiental</td>
                                <td style="text-align: center; font-weight: 700;">${cuadrillasCount['Inspector Fiscalización']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">Horario Hábil</td>
                                <td style="text-align: right;"><span style="color: #0284c7; font-weight: 700;">● Fiscalizando en Campo</span></td>
                            </tr>
                            <tr>
                                <td>🚨 Equipo Serenazgo / Alerta Carmen</td>
                                <td style="text-align: center; font-weight: 700;">${cuadrillasCount['Equipo Serenazgo']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">24 Horas / Turno Rotativo</td>
                                <td style="text-align: right;"><span style="color: #dc2626; font-weight: 700;">● Guardia Permanente</span></td>
                            </tr>
                            <tr>
                                <td>⚠️ Solicitudes Pendientes de Asignación</td>
                                <td style="text-align: center; font-weight: 700; color: ${cuadrillasCount['Sin Asignar'] > 0 ? '#dc2626' : '#059669'};">${cuadrillasCount['Sin Asignar']}</td>
                                <td style="text-align: center; font-size: 10px; color: #475569;">Mesa de Partes GDA</td>
                                <td style="text-align: right;">${cuadrillasCount['Sin Asignar'] > 0 ? '<span style="color: #dc2626; font-weight: 800;">Requiere Despacho Urgente</span>' : '<span style="color: #059669; font-weight: 700;">100% Atendidas</span>'}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Sección 3: Casos Prioritarios y Vencidos (>24h) -->
                <div style="margin-bottom: 20px;">
                    <h4 style="margin: 0 0 8px; font-size: 12px; color: #b91c1c; text-transform: uppercase; font-weight: 800; border-bottom: 1.5px solid #b91c1c; padding-bottom: 3px;">
                        <i class="fa-solid fa-triangle-exclamation"></i> 3. Casos Críticos con Exceso de SLA (&gt;24 Horas)
                    </h4>
                    <table class="informe-table-print">
                        <thead>
                            <tr>
                                <th>N° Ticket</th>
                                <th>Servicio</th>
                                <th>Dirección / Lugar</th>
                                <th>Vecino Solicitante</th>
                                <th>Tiempo Transcurrido</th>
                                <th>Cuadrilla Responsable</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filasCriticasHTML}
                        </tbody>
                    </table>
                </div>

                <!-- Sección 4: Bloque de Validación Oficial, Sello y Firmas -->
                <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 24px; padding-top: 14px; border-top: 1px dashed #cbd5e1;">
                    <!-- Sello Circular de Visto Bueno Municipal -->
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 78px; height: 78px; border: 2px dashed #047857; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 4px; box-sizing: border-box; background: rgba(4,120,87,0.04);">
                            <span style="font-size: 6.5px; font-weight: 800; color: #047857; text-transform: uppercase; line-height: 1;">MUNICIPALIDAD DISTRITAL</span>
                            <span style="font-size: 7px; font-weight: 900; color: #064e3b; margin: 2px 0;">V° B°</span>
                            <span style="font-size: 6.5px; font-weight: 800; color: #047857; text-transform: uppercase; line-height: 1;">GESTIÓN AMBIENTAL</span>
                            <span style="font-size: 6px; color: #64748b;">2026</span>
                        </div>
                        <div style="font-size: 9.5px; color: #64748b;">
                            <div>Hash de Integridad: <code style="font-size: 8.5px; color: #0f172a; font-weight: 700;">${hashVerificador}</code></div>
                            <div>Validez: Documento emitido con firma digitalizada conforme a ley.</div>
                            <div style="color: #047857; font-weight: 700; margin-top: 2px;">✔ Verificación en Central GDA MCLR Aprobada</div>
                        </div>
                    </div>

                    <!-- Firmas de Autoridades -->
                    <div class="informe-firma-box" style="display: flex; gap: 24px;">
                        <div class="informe-firma-item" style="text-align: center; width: 170px;">
                            <div class="informe-linea-firma" style="border-top: 1px solid #334155; margin-bottom: 4px;"></div>
                            <strong style="font-size: 11px; color: #0f172a; display: block;">Gerencia de Desarrollo Ambiental</strong>
                            <span style="font-size: 9.5px; color: #64748b;">Municipalidad de Carmen de la Legua</span>
                        </div>
                        <div class="informe-firma-item" style="text-align: center; width: 170px;">
                            <div class="informe-linea-firma" style="border-top: 1px solid #334155; margin-bottom: 4px;"></div>
                            <strong style="font-size: 11px; color: #0f172a; display: block;">Ricardo Alonso Rodriguez Malaver</strong>
                            <span style="font-size: 9.5px; color: #64748b;">DNI: 12345678 • Resp. Técnico</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modalInforme.style.display = 'flex';
        modalInforme.classList.add('show');
    };

    window.cerrarInformeEjecutivoModal = function() {
        if (!modalInforme) return;
        modalInforme.style.display = 'none';
        modalInforme.classList.remove('show');
    };

    if (btnExportPdf) {
        btnExportPdf.addEventListener('click', window.abrirInformeEjecutivoModal);
    }
    if (btnImprimirInforme) {
        btnImprimirInforme.addEventListener('click', () => {
            window.print();
        });
    }
    if (btnCerrarModalInforme) {
        btnCerrarModalInforme.addEventListener('click', window.cerrarInformeEjecutivoModal);
    }
    if (modalInforme) {
        modalInforme.addEventListener('click', (e) => {
            if (e.target === modalInforme) {
                window.cerrarInformeEjecutivoModal();
            }
        });
    }
});
