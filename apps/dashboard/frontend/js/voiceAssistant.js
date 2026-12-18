/**
 * ASISTENTE DE VOZ INTELIGENTE C3 — COPILOT CONECTADO A IA GENERATIVA
 * Control Municipal — Mando General & Gestión Presupuestal
 * 
 * Capacidades:
 * 1. Reconocimiento de voz continuo con transcripción en vivo en pantalla.
 * 2. Comprensión en lenguaje natural 100% autónoma vía OpenJarvis (Local) y Motor C3
 *    con inyección de contexto operativo y municipal en tiempo real.
 * 3. Ejecución directa de órdenes y control de todos los botones de la interfaz:
 *    - Desplegar / ocultar panel izquierdo (sidebar)
 *    - Notificaciones operativas
 *    - Actualizar / sincronizar padrón
 *    - Registro de nuevo colaborador
 *    - Navegación a todas las secciones (Mando General, Analíticas, Personal, Historial, Mapa, Finanzas)
 *    - Ir al Editor de Dashboard / Builder
 *    - Búsqueda por DNI o nombre en tiempo real
 *    - Alternar modo oscuro / claro
 * 4. Asesoría estratégica y recomendaciones proactivas sobre la dotación municipal.
 * 5. Motor semántico inteligente de respaldo local (resuelve consultas sin fallar).
 * 6. Síntesis de voz ejecutiva con protección contra eco y bucles de audio.
 */

(function() {
    'use strict';

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const synth = window.speechSynthesis;
    const hasSpeechRec = !!SpeechRecognition;

    let recognition = null;
    let isSpeaking = false;
    let lastSpokenText = '';
    let lastCommandTime = 0;
    let lastHandledPhrase = '';
    let isListeningActive = false;
    let userEnabled = false;
    let wakeWordActiveTime = 0;
    let hudTimeout = null;
    let speakingEndedAt = 0;
    let speakingSafetyTimer = null;
    let isQueryingAi = false;
    let isCopilotOpen = false;

    /**
     * Normalizar cadenas de audio para procesamiento
     */
    function normalizarAudio(str) {
        if (!str) return '';
        return str.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¿?¡!]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    /**
     * Actualiza el botón de estado en la cabecera
     */
    function actualizarBotonCabecera(activo) {
        const btn = document.getElementById('voice-assistant-toggle-btn');
        const label = document.getElementById('voice-header-label');
        if (!btn) return;

        if (activo) {
            btn.classList.add('listening');
            if (label) label.textContent = 'Escuchando';
        } else {
            btn.classList.remove('listening');
            if (label) label.textContent = 'Voz C3';
        }
    }

    /**
     * Indicador HUD Holográfico en Pantalla (Diseño Táctico C3)
     */
    function actualizarHUD(estado, mensaje, icono = 'fa-solid fa-headset') {
        let hud = document.getElementById('c3-voice-hud-indicator');
        if (!hud) {
            hud = document.createElement('div');
            hud.id = 'c3-voice-hud-indicator';
            hud.style.cssText = `
                position: fixed;
                bottom: 24px;
                right: 24px;
                background: rgba(15, 23, 42, 0.95);
                color: #ffffff;
                padding: 11px 20px;
                border-radius: 9999px;
                font-size: 13px;
                font-weight: 600;
                display: flex;
                align-items: center;
                gap: 12px;
                box-shadow: 0 12px 35px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(56, 189, 248, 0.35);
                backdrop-filter: blur(18px);
                z-index: 999999;
                opacity: 0;
                transform: translateY(16px) scale(0.96);
                transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1), transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                pointer-events: none;
                font-family: 'Inter', sans-serif;
                max-width: 480px;
                word-break: break-word;
            `;
            document.body.appendChild(hud);
        }

        let pulseColor = '#38bdf8';
        if (estado === 'thinking') pulseColor = '#a855f7';
        else if (estado === 'speaking') pulseColor = '#10b981';
        else if (estado === 'error') pulseColor = '#ef4444';

        const pulseDot = `<span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${pulseColor}; box-shadow:0 0 10px ${pulseColor}; animation: c3Pulse 1.2s infinite ease-in-out;"></span>`;

        hud.innerHTML = `
            ${pulseDot}
            <i class="${icono}" style="color: ${pulseColor}; font-size: 14px;"></i>
            <span style="letter-spacing: 0.01em;">${mensaje}</span>
        `;
        hud.style.opacity = '1';
        hud.style.transform = 'translateY(0) scale(1)';

        if (hudTimeout) clearTimeout(hudTimeout);
        hudTimeout = setTimeout(() => {
            if (hud && !isSpeaking && !isQueryingAi) {
                hud.style.opacity = '0';
                hud.style.transform = 'translateY(16px) scale(0.96)';
            }
        }, estado === 'listening' ? 4500 : 5000);
    }

    // Inyectar animación CSS para el pulso del HUD si no existe
    if (!document.getElementById('c3-voice-styles')) {
        const style = document.createElement('style');
        style.id = 'c3-voice-styles';
        style.textContent = `
            @keyframes c3Pulse {
                0%, 100% { transform: scale(1); opacity: 0.85; }
                50% { transform: scale(1.4); opacity: 1; filter: drop-shadow(0 0 6px #38bdf8); }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Gestión del chat y estado visual del Copiloto Municipal
     */
    function agregarMensajeChat(tipo, texto) {
        const box = document.getElementById('copilot-chat-box');
        if (!box) return;

        const bubble = document.createElement('div');
        bubble.className = `copilot-bubble ${tipo}`;

        if (tipo === 'assistant') {
            bubble.innerHTML = `
                <i class="fa-solid fa-robot"></i>
                <div class="bubble-text">${texto}</div>
            `;
        } else {
            bubble.innerHTML = `
                <div class="bubble-text">${texto}</div>
            `;
        }
        box.appendChild(bubble);
        box.scrollTop = box.scrollHeight;
    }

    /**
     * Muestra tarjeta ejecutiva multimodal de recomendación / asesoría IA
     */
    function mostrarTarjetaRecomendacion(titulo, badgeType, badgeLabel, statsArray, pointsArray, actionsArray) {
        let statsHtml = '';
        if (statsArray && statsArray.length > 0) {
            statsHtml = `<div class="copilot-rec-stats">` + statsArray.map(s => `
                <div class="copilot-stat-item">
                    <div class="copilot-stat-label">${s.label}</div>
                    <div class="copilot-stat-val" style="${s.color ? 'color:' + s.color : ''}">${s.val}</div>
                </div>
            `).join('') + `</div>`;
        }

        let pointsHtml = '';
        if (pointsArray && pointsArray.length > 0) {
            pointsHtml = `<ul class="copilot-rec-points">` + pointsArray.map(p => `
                <li><i class="fa-solid fa-circle-check"></i> <span>${p}</span></li>
            `).join('') + `</ul>`;
        }

        let actionsHtml = '';
        if (actionsArray && actionsArray.length > 0) {
            actionsHtml = `<div class="copilot-rec-actions">` + actionsArray.map((a, i) => `
                <button type="button" class="copilot-rec-btn" data-action-idx="${i}"><i class="${a.icon || 'fa-solid fa-arrow-right'}"></i> ${a.label}</button>
            `).join('') + `</div>`;
        }

        const cardHtml = `
            <div class="copilot-rec-card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="copilot-rec-badge ${badgeType || 'advisor'}">${badgeLabel || 'Asesoría C3'}</span>
                    <span style="font-size:10px; color:var(--text-muted); font-weight:700;"><i class="fa-solid fa-brain" style="color:var(--accent-blue);"></i> IA MUNICIPAL</span>
                </div>
                <div style="font-weight:700; font-size:12.5px; color:var(--text-primary); margin:2px 0;">${titulo}</div>
                ${statsHtml}
                ${pointsHtml}
                ${actionsHtml}
            </div>
        `;

        // 1. Si el chat del copiloto está abierto, insertarlo en el chat
        if (isCopilotOpen) {
            agregarMensajeChat('assistant', cardHtml);
            const box = document.getElementById('copilot-chat-box');
            if (box && actionsArray) {
                const btns = box.querySelectorAll('.copilot-rec-btn');
                btns.forEach(btn => {
                    const idx = btn.getAttribute('data-action-idx');
                    if (idx !== null && actionsArray[idx] && !btn._hasClickBound) {
                        btn._hasClickBound = true;
                        btn.onclick = (e) => {
                            e.preventDefault();
                            if (actionsArray[idx].onClick) actionsArray[idx].onClick();
                            else if (actionsArray[idx].target) {
                                const navLink = document.querySelector(`[data-target="${actionsArray[idx].target}"]`);
                                if (navLink) navLink.click();
                            }
                        };
                    }
                });
            }
        }

        // 2. Si el copiloto está cerrado, mostrar la tarjeta ejecutiva flotante en pantalla
        if (!isCopilotOpen) {
            let floatEl = document.getElementById('c3-floating-rec-popup');
            if (!floatEl) {
                floatEl = document.createElement('div');
                floatEl.id = 'c3-floating-rec-popup';
                floatEl.className = 'c3-floating-recommendation';
                document.body.appendChild(floatEl);
            }
            floatEl.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span class="copilot-rec-badge ${badgeType || 'advisor'}">${badgeLabel || 'Asesoría C3'}</span>
                    <button type="button" id="c3-floating-close-btn" style="background:none; border:none; color:var(--text-muted); font-size:14px; cursor:pointer; padding:2px 6px;">✕</button>
                </div>
                <div style="font-weight:700; font-size:13px; color:var(--text-primary); margin-bottom:6px;">${titulo}</div>
                ${statsHtml}
                ${pointsHtml}
                ${actionsHtml}
            `;
            floatEl.style.display = 'block';
            floatEl.style.opacity = '1';

            const closeBtn = floatEl.querySelector('#c3-floating-close-btn');
            if (closeBtn) closeBtn.onclick = () => { floatEl.remove(); };

            if (actionsArray) {
                const btns = floatEl.querySelectorAll('.copilot-rec-btn');
                btns.forEach(btn => {
                    const idx = btn.getAttribute('data-action-idx');
                    if (idx !== null && actionsArray[idx]) {
                        btn.onclick = (e) => {
                            e.preventDefault();
                            if (actionsArray[idx].onClick) actionsArray[idx].onClick();
                            else if (actionsArray[idx].target) {
                                const navLink = document.querySelector(`[data-target="${actionsArray[idx].target}"]`);
                                if (navLink) navLink.click();
                            }
                            floatEl.remove();
                        };
                    }
                });
            }

            clearTimeout(window._c3FloatingRecTimeout);
            window._c3FloatingRecTimeout = setTimeout(() => {
                if (floatEl && floatEl.parentNode) {
                    floatEl.style.opacity = '0';
                    setTimeout(() => { if (floatEl && floatEl.parentNode) floatEl.remove(); }, 250);
                }
            }, 14000);
        }

        return cardHtml;
    }

    function actualizarTextoEscuchando(texto) {
        const hint = document.getElementById('copilot-mic-hint');
        if (hint && isListeningActive) {
            hint.innerHTML = `<span style="color: #38bdf8; font-weight: 600;"><i class="fa-solid fa-microphone"></i> "${texto}..."</span>`;
        }
    }

    function actualizarEstadoUI(hintCustom) {
        const badge = document.getElementById('copilot-status-badge');
        const dot = document.getElementById('copilot-status-dot');
        const stage = document.getElementById('copilot-audio-stage');
        const hint = document.getElementById('copilot-mic-hint');

        if (isSpeaking) {
            if (badge) { badge.textContent = 'Hablando'; badge.className = 'copilot-badge speaking'; }
            if (dot) { dot.className = 'copilot-pulse-dot speaking'; }
            if (stage) { stage.classList.remove('is-listening'); }
            if (hint) { hint.textContent = hintCustom || 'El copiloto está respondiendo...'; }
        } else if (isListeningActive) {
            if (badge) { badge.textContent = 'Escuchando'; badge.className = 'copilot-badge listening'; }
            if (dot) { dot.className = 'copilot-pulse-dot listening'; }
            if (stage) { stage.classList.add('is-listening'); }
            if (hint) { hint.textContent = hintCustom || 'Escuchando... di un comando o haz clic para pausar'; }
        } else {
            if (badge) { badge.textContent = 'Listo'; badge.className = 'copilot-badge'; }
            if (dot) { dot.className = 'copilot-pulse-dot'; }
            if (stage) { stage.classList.remove('is-listening'); }
            if (hint) { hint.textContent = hintCustom || (hasSpeechRec ? 'Micrófono en pausa. Haz clic en el botón para hablar o escribe abajo.' : 'Modo texto activo. Escribe tu consulta abajo.'); }
        }
    }

    /**
     * Pausar temporalmente el micrófono mientras la IA habla para evitar eco
     */
    function pausarMicrofonoTemporal() {
        if (recognition && isListeningActive) {
            try { recognition.abort(); } catch (e) {}
        }
        isListeningActive = false;
        actualizarBotonCabecera(false);
    }

    /**
     * Síntesis de voz con protección contra eco
     */
    function finalizarHabla(callback) {
        if (speakingSafetyTimer) { clearTimeout(speakingSafetyTimer); speakingSafetyTimer = null; }
        if (!isSpeaking) return;
        isSpeaking = false;
        speakingEndedAt = Date.now();
        actualizarEstadoUI();
        if (userEnabled && isCopilotOpen && hasSpeechRec) {
            iniciarMicrofono();
        }
        if (callback) callback();
    }

    function responderPorVoz(mensaje, callback) {
        lastSpokenText = normalizarAudio(mensaje);
        agregarMensajeChat('assistant', mensaje);

        if (!synth) {
            actualizarHUD('done', mensaje, 'fa-solid fa-comment-dots');
            if (callback) callback();
            return;
        }

        pausarMicrofonoTemporal();
        try { synth.cancel(); } catch (e) {}

        const utterance = new SpeechSynthesisUtterance(mensaje);
        utterance.lang = 'es-PE';
        utterance.rate = 1.05;
        utterance.pitch = 1.0;

        const voces = synth.getVoices();
        const vozEspanol = voces.find(v => v.lang.startsWith('es-') || v.lang.includes('es'));
        if (vozEspanol) utterance.voice = vozEspanol;

        isSpeaking = true;
        actualizarBotonCabecera(false);
        actualizarEstadoUI();
        actualizarHUD('speaking', mensaje, 'fa-solid fa-volume-high');

        utterance.onend = () => {
            setTimeout(() => finalizarHabla(callback), 250);
        };

        utterance.onerror = () => finalizarHabla(callback);

        if (speakingSafetyTimer) clearTimeout(speakingSafetyTimer);
        speakingSafetyTimer = setTimeout(() => finalizarHabla(callback), Math.min(25000, 3000 + mensaje.length * 85));

        try {
            synth.speak(utterance);
        } catch (e) {
            finalizarHabla(callback);
        }
    }

    /**
     * Contexto en tiempo real del Dashboard y su modelo de datos
     */
    function obtenerContextoDashboard() {
        const personal = (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0)
            ? window.dataGlobalPersonal
            : (window.personas || []);

        const totalPersonal = personal.length;

        const conteoSedes = {};
        const conteoAreas = {};
        const conteoCargos = {};

        personal.forEach(p => {
            let sede = (p['SEDE'] || 'Sin Sede').toString().trim().toUpperCase();
            if (sede.includes('SEGURIDAD')) sede = 'SEGURIDAD CIUDADANA';
            const area = (p['AREA'] || 'Sin Área').toString().trim();
            const cargo = (p['CARGO'] || 'Sin Cargo').toString().trim();

            conteoSedes[sede] = (conteoSedes[sede] || 0) + 1;
            conteoAreas[area] = (conteoAreas[area] || 0) + 1;
            conteoCargos[cargo] = (conteoCargos[cargo] || 0) + 1;
        });

        const sedesOrdenadas = Object.keys(conteoSedes).sort((a, b) => conteoSedes[b] - conteoSedes[a]);
        const topSede = sedesOrdenadas[0] || 'Ninguna';
        const topSedeCount = conteoSedes[topSede] || 0;

        const areasOrdenadas = Object.keys(conteoAreas).sort((a, b) => conteoAreas[b] - conteoAreas[a]);
        const topArea = areasOrdenadas[0] || 'Ninguna';
        const topAreaCount = conteoAreas[topArea] || 0;

        const cargosOrdenados = Object.keys(conteoCargos).sort((a, b) => conteoCargos[b] - conteoCargos[a]);
        const topCargo = cargosOrdenados[0] || 'Ninguna';
        const topCargoCount = conteoCargos[topCargo] || 0;

        let vistaActiva = 'Mando General';
        let activeSectionId = 'view-dashboard';
        const activeSection = document.querySelector('.view-section.active');
        if (activeSection) {
            const vid = activeSection.id;
            activeSectionId = vid;
            if (vid === 'view-dashboard') vistaActiva = 'Centro de Mando General';
            else if (vid === 'view-analiticas') vistaActiva = 'Analíticas de Dotación & Especialidades';
            else if (vid === 'view-personal') vistaActiva = 'Directorio de Personal Municipal';
            else if (vid === 'view-historial') vistaActiva = 'Historial & Auditoría de Operaciones';
            else if (vid === 'view-ubicaciones') vistaActiva = 'Centro Geoespacial de Sedes (Mapa)';
            else if (vid === 'view-finanzas') vistaActiva = 'Presupuesto & Gastos';
        }

        return {
            personal,
            totalPersonal,
            conteoSedes,
            sedesOrdenadas,
            topSede,
            topSedeCount,
            topSedes3: sedesOrdenadas.slice(0, 3),
            conteoAreas,
            areasOrdenadas,
            topArea,
            topAreaCount,
            topAreas3: areasOrdenadas.slice(0, 3),
            conteoCargos,
            cargosOrdenados,
            topCargo,
            topCargoCount,
            topCargos3: cargosOrdenados.slice(0, 3),
            vistaActiva,
            activeSectionId
        };
    }

    /**
     * Ejecuta acciones automáticas sobre la UI del Dashboard derivadas de la IA
     */
    function ejecutarAccionUI(action) {
        if (!action || !action.type || action.type === 'none') return;

        const type = action.type;
        const target = action.target || '';

        // 1. Control del Panel Izquierdo / Barra Lateral
        if (type === 'toggle_sidebar') {
            const sidebarBtn = document.getElementById('sidebar-toggle-btn');
            const sidebar = document.getElementById('main-sidebar');
            const isDesktop = window.innerWidth > 768;
            const isCollapsed = document.body.classList.contains('sidebar-collapsed');
            const isOpenMobile = sidebar && sidebar.classList.contains('open');

            if (target === 'open') {
                if (isDesktop) {
                    if (isCollapsed && sidebarBtn) sidebarBtn.click();
                } else {
                    if (!isOpenMobile && sidebarBtn) sidebarBtn.click();
                }
            } else if (target === 'close') {
                if (isDesktop) {
                    if (!isCollapsed && sidebarBtn) sidebarBtn.click();
                } else {
                    if (isOpenMobile && sidebarBtn) sidebarBtn.click();
                }
            } else {
                if (sidebarBtn) sidebarBtn.click();
                else if (sidebar) sidebar.classList.toggle('open');
            }
            return;
        }

        // 2. Notificaciones
        if (type === 'open_notifications') {
            const notifBtn = document.getElementById('notif-btn');
            if (notifBtn) notifBtn.click();
            return;
        }

        // 3. Formulario Nuevo Colaborador
        if (type === 'new_personal') {
            const btnNuevo = document.getElementById('btn-nuevo-personal');
            if (btnNuevo) btnNuevo.click();
            return;
        }

        // 4. Editor de Dashboard / Builder
        if (type === 'navigate_builder') {
            window.location.href = 'builder.html';
            return;
        }

        // 5. Navegación entre vistas (Soporte integral 11 módulos)
        if (type === 'navigate' && target) {
            let targetId = target;
            if (!targetId.startsWith('view-')) {
                const t = target.toLowerCase();
                if (t.includes('locador') || t.includes('personal') || t.includes('directorio') || t.includes('nomina') || t.includes('trabajador')) targetId = 'view-siga-locadores';
                else if (t.includes('logistica') || t.includes('adquisicion') || t.includes('compra') || t.includes('orden')) targetId = 'view-siga-logistica';
                else if (t.includes('proveedor') || t.includes('padron')) targetId = 'view-siga-proveedores';
                else if (t.includes('patrimonio') || t.includes('activo') || t.includes('bien') || t.includes('margesi')) targetId = 'view-siga-patrimonio';
                else if (t.includes('necesidad') || t.includes('cmn') || t.includes('multianual') || t.includes('requerimiento')) targetId = 'view-siga-presupuesto';
                else if (t.includes('siaf') || t.includes('trazabilidad') || t.includes('fase')) targetId = 'view-siga-siaf';
                else if (t.includes('analitica') || t.includes('grafic') || t.includes('dotacion')) targetId = 'view-analiticas';
                else if (t.includes('mapa') || t.includes('ubicaci') || t.includes('geoespacial') || t.includes('sede')) targetId = 'view-ubicaciones';
                else if (t.includes('historial') || t.includes('auditoria') || t.includes('bitacora') || t.includes('modificac') || t.includes('log') || t.includes('cambio')) targetId = 'view-historial';
                else if (t.includes('finanza') || t.includes('presupuesto') || t.includes('gasto')) targetId = 'view-finanzas';
                else targetId = 'view-dashboard';
            }
            if (targetId === 'view-personal') targetId = 'view-siga-locadores';
            const navLink = document.querySelector(`[data-target="${targetId}"]`);
            if (navLink) navLink.click();
            return;
        }

        // 6.0 Filtrar por Múltiples Áreas Simultáneas (0ms sin lag)
        if (type === 'filter_areas') {
            const navPersonal = document.querySelector('[data-target="view-siga-locadores"]') || document.querySelector('[data-target="view-personal"]');
            if (navPersonal) navPersonal.click();

            const targets = Array.isArray(action.targets)
                ? action.targets
                : (action.target ? [action.target] : []);
            window.filtroAreasActivas = targets;

            const searchInput = document.getElementById('search-input');
            const filterSede = document.getElementById('filter-sede-dir');
            const filterArea = document.getElementById('filter-area-dir');

            if (searchInput) searchInput.value = '';
            if (filterSede) filterSede.value = '';
            if (filterArea) filterArea.value = '';

            if (window.aplicarFiltrosDirectorio) {
                window.aplicarFiltrosDirectorio();
            }
            return;
        }

        // 6. Búsqueda por DNI o Nombre o Área Única
        if ((type === 'search_dni' || type === 'search_name' || type === 'filter_area' || type === 'filter_sede') && target) {
            const navPersonal = document.querySelector('[data-target="view-siga-locadores"]') || document.querySelector('[data-target="view-personal"]');
            if (navPersonal) navPersonal.click();

            if (type === 'filter_area') {
                window.filtroAreasActivas = [target];
                const searchInput = document.getElementById('search-input');
                const filterSede = document.getElementById('filter-sede-dir');
                const filterArea = document.getElementById('filter-area-dir');
                if (searchInput) searchInput.value = '';
                if (filterSede) filterSede.value = '';
                if (filterArea) filterArea.value = '';
                if (window.aplicarFiltrosDirectorio) {
                    window.aplicarFiltrosDirectorio();
                }
            } else {
                const searchInput = document.getElementById('search-input');
                if (searchInput) {
                    searchInput.value = target;
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                    if (window.aplicarFiltrosDirectorio) {
                        window.aplicarFiltrosDirectorio();
                    }
                    searchInput.focus();
                }
            }
            return;
        }

        // 6.1 Mostrar Todos los Colaboradores (quitar filtros y restablecer directorio)
        if (type === 'show_all_personal') {
            const navPersonal = document.querySelector('[data-target="view-personal"]');
            if (navPersonal) navPersonal.click();

            window.filtroAreasActivas = null;

            const searchInput = document.getElementById('search-input');
            const filterSede = document.getElementById('filter-sede-dir');
            const filterArea = document.getElementById('filter-area-dir');

            if (searchInput) {
                searchInput.value = '';
                searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                searchInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
            }
            if (filterSede) {
                filterSede.value = '';
                filterSede.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (filterArea) {
                filterArea.value = '';
                filterArea.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (window.aplicarFiltrosDirectorio) {
                window.aplicarFiltrosDirectorio();
            }
            const rows = document.querySelectorAll('#tabla-body tr');
            rows.forEach(r => { r.style.display = ''; });
            return;
        }

        // 7. Tema Claro / Oscuro
        if (type === 'theme') {
            if (target === 'dark' || target === 'light') {
                if (window.applyTheme) window.applyTheme(target);
            } else {
                const toggle = document.getElementById('btn-theme-toggle') || document.getElementById('theme-toggle');
                if (toggle) toggle.click();
            }
            return;
        }

        // 8. Descargar / Exportar archivo Excel o CSV (Comando Jarvis C3)
        if (type === 'export_csv' || type === 'download_excel') {
            if (target === 'historial') {
                const btnHistorial = document.getElementById('btn-export-historial-csv');
                if (btnHistorial) { btnHistorial.click(); return; }
            }
            const btnDir = document.getElementById('btn-export-csv');
            const btnHistorial = document.getElementById('btn-export-historial-csv');
            if (btnDir) {
                btnDir.click();
            } else if (btnHistorial) {
                btnHistorial.click();
            } else if (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0) {
                const headers = ['N°', 'SEDE', 'AREA', 'NOMBRES Y APELLIDOS', 'DNI', 'CARGO'];
                let csvContent = '\uFEFF' + headers.join(';') + '\n';
                window.dataGlobalPersonal.forEach((p, idx) => {
                    csvContent += `"${idx + 1}";"${p.SEDE || ''}";"${p.AREA || ''}";"${p['NOMBRES Y APELLIDOS'] || p.NOMBRE || ''}";"${p.DNI || ''}";"${p.CARGO || ''}"\n`;
                });
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'Directorio_Personal_C3.csv';
                a.click();
            }
            return;
        }

        // 9. Sincronización de padrón central
        if (type === 'refresh') {
            const btnSync = document.getElementById('sync-btn');
            if (btnSync) btnSync.click();
            return;
        }

        // 10. Recargar tabla de personal
        if (type === 'reload_table') {
            const btnActualizar = document.getElementById('btn-actualizar-tabla');
            if (btnActualizar) btnActualizar.click();
            return;
        }

        // 11. Sincronizar Historial
        if (type === 'sync_historial') {
            const btnSyncHist = document.getElementById('btn-sync-historial');
            if (btnSyncHist) btnSyncHist.click();
            return;
        }

        // 12. Marcar notificaciones como leídas
        if (type === 'mark_notifications_read') {
            const markBtn = document.getElementById('mark-read-btn');
            if (markBtn) markBtn.click();
            return;
        }

        // 13. Pantalla Completa
        if (type === 'toggle_fullscreen') {
            const fsBtn = document.getElementById('btn-fullscreen');
            if (fsBtn) fsBtn.click();
            return;
        }

        // 14. Cerrar sesión
        if (type === 'logout') {
            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) logoutBtn.click();
            return;
        }

        // 15. Filtros del Mapa Geoespacial
        if (type === 'map_filter') {
            const navMapa = document.querySelector('[data-target="view-ubicaciones"]');
            if (navMapa) navMapa.click();
            const val = (target || 'TODOS').toUpperCase();
            const filterBtn = document.querySelector(`.map-filter-btn[data-filter="${val}"]`) ||
                              document.querySelector(`.map-filter-btn[data-filter*="${val}"]`);
            if (filterBtn) filterBtn.click();
            return;
        }

        // 16. Alternar Sectores en el Mapa
        if (type === 'map_toggle_sectores') {
            const navMapa = document.querySelector('[data-target="view-ubicaciones"]');
            if (navMapa) navMapa.click();
            const btn = document.getElementById('btn-toggle-sectores');
            if (btn) btn.click();
            return;
        }

        // 17. Marcar Distrito en el Mapa
        if (type === 'map_toggle_distrito') {
            const navMapa = document.querySelector('[data-target="view-ubicaciones"]');
            if (navMapa) navMapa.click();
            const btn = document.getElementById('btn-toggle-distrito');
            if (btn) btn.click();
            return;
        }

        // 18. Cierre de modal o ventanas emergentes
        if (type === 'close_modal') {
            const activeModal = document.querySelector('.modal.active, .modal.show, .custom-modal.active');
            if (activeModal) {
                const closeBtn = activeModal.querySelector('.modal-close, .close-btn, [data-dismiss="modal"]');
                if (closeBtn) closeBtn.click();
                else activeModal.classList.remove('active', 'show');
            }
            return;
        }
    }

    /**
     * Lector dinámico de opciones y botones según la pantalla activa
     */
    function leerOpcionesYBotones(ctx) {
        const vid = ctx.activeSectionId || 'view-dashboard';

        if (vid === 'view-personal') {
            return 'En el Directorio de Personal tienes estas opciones: 1, Botón Nuevo Personal para registrar colaboradores. 2, Botón Exportar CSV para descargar la nómina en Excel. 3, Botón Recargar tabla. 4, Filtros desplegables por Sede y por Área. Y 5, Buscador por DNI o nombre. ¿Cuál deseas accionar?';
        }

        if (vid === 'view-ubicaciones') {
            return 'En el Centro Geoespacial tienes las opciones: 1, Botón Seguridad Ciudadana, para ver bases de patrullaje. 2, Botón Limpieza Pública. 3, Botón Administrativos. 4, Botón Todo el Personal. 5, Botón Sectores, para delimitar cuadrantes distritales. Y 6, Botón Distrito, para marcar el perímetro distrital. ¿Cuál deseas activar?';
        }

        if (vid === 'view-historial') {
            return 'En el Historial y Auditoría tienes las opciones: 1, Botón Exportar Auditoría a CSV para descargar la bitácora en Excel. 2, Botón Actualizar Historial. 3, Filtro por acciones de Crear, Modificar o Eliminar. Y 4, Buscador cronológico por DNI o responsable. ¿Qué orden ejecutamos?';
        }

        if (vid === 'view-analiticas') {
            return 'En Analíticas tienes las opciones: Visualizar el gráfico de distribución por Área, el gráfico de personal por Sede, la ocupación por base y la matriz de distribución por sedes. Puedes pedirme explicarte cualquiera de ellos o volver al Mando General.';
        }

        if (vid === 'view-finanzas') {
            return 'En el módulo de Presupuesto & Gastos puedes supervisar el presupuesto anual asignado, monitorear el total ejecutado, el saldo en caja y consultar la tabla de pagos operativos.';
        }

        // Default: Centro de Mando General
        return 'En el Centro de Mando tienes los siguientes botones y funciones: 1, Botón Actualizar Padrón, para sincronizar en vivo. 2, Botón Ver Analíticas. 3, Campana de Notificaciones. 4, Modo Oscuro o Claro. 5, Editor de Dashboard. Y en el menú lateral puedes acceder a Personal, Mapa, Historial o Presupuesto & Gastos. ¿Qué deseas hacer?';
    }

    /**
     * Lector de datos financieros en vivo del Dashboard
     */
    function leerDatosFinanzas() {
        const elPresupuesto = document.getElementById('kpi-presupuesto-anual');
        const elEjecutado = document.getElementById('kpi-presupuesto-ejecutado');
        const elSaldo = document.getElementById('kpi-presupuesto-saldo');

        const presupuesto = elPresupuesto ? elPresupuesto.textContent.trim() : 'S/ 4,500,000';
        const ejecutado = elEjecutado ? elEjecutado.textContent.trim() : 'S/ 1,850,200';
        const saldo = elSaldo ? elSaldo.textContent.trim() : 'S/ 2,649,800';

        return {
            presupuesto,
            ejecutado,
            saldo
        };
    }

    /**
     * Lector en vivo de la pantalla activa del Dashboard (sin repetir número de colaboradores)
     */
    function leerPantallaEnVivo(ctx) {
        const fin = leerDatosFinanzas();
        const activeSection = document.querySelector('.view-section.active');
        const vid = activeSection ? activeSection.id : 'view-dashboard';

        if (vid === 'view-finanzas') {
            return `Estás en el módulo de Control de Presupuesto & Gastos. Presupuesto anual: ${fin.presupuesto}. Ejecutado acumulado: ${fin.ejecutado}. Saldo disponible en caja: ${fin.saldo}.`;
        }
        if (vid === 'view-analiticas') {
            return `Estás en Analíticas de Dotación. El área principal es ${ctx.topArea} y la sede principal de operaciones es ${ctx.topSede}.`;
        }
        if (vid === 'view-personal') {
            return `Estás en el Directorio de Personal Municipal. Aquí puedes dar de alta colaboradores, descargar la nómina en Excel y filtrar por sede o área.`;
        }
        if (vid === 'view-ubicaciones') {
            return `Estás en el Centro Geoespacial. En el mapa interactivo se encuentran ubicadas las sedes y dependencias municipales.`;
        }
        if (vid === 'view-historial') {
            return `Estás en el Historial de Operaciones y Auditoría, donde se registran las altas, modificaciones y eventos de los colaboradores.`;
        }

        // Por defecto: Centro de Mando General
        return `Estás en el Centro de Control Municipal. Aquí puedes supervisar el presupuesto, sedes, áreas y personal municipal.`;
    }

    /**
     * Detecta si la orden del usuario solicita ver a todos los trabajadores / colaboradores
     */
    function esComandoMostrarTodos(clean) {
        if (!clean) return false;
        return (
            /todos los que trabajan|todas las personas que trabajan|todos los que laboran|quienes son todos los que trabajan|quienes trabajan todos/.test(clean) ||
            /(?:muestra|muestrame|mostrar|ver|ensename|listar|pon|despliega)\s+(?:a\s+)?(?:todos|toda)\s+(?:el\s+personal|los\s+trabajadores|los\s+colaboradores|los\s+empleados|los\s+que\s+trabajan|la\s+nomina|los\s+registrados)/.test(clean) ||
            /(?:ver\s+a?\s*todos|mostrar\s+a?\s*todos|muestrame\s+a?\s*todos|ensename\s+a?\s*todos|quitar\s+filtros?|limpiar\s+filtros?|borrar\s+filtros?|sin\s+filtros?)/.test(clean) ||
            /^(?:todos\s+los\s+trabajadores|todos\s+los\s+colaboradores|todo\s+el\s+personal|todos\s+los\s+que\s+trabajan|todos\s+los\s+que\s+laboran)$/.test(clean) ||
            /^(?:quienes\s+trabajan|quien\s+trabaja|quienes\s+laboran)$/.test(clean)
        );
    }

    /**
     * Detecta si el usuario solicita una respuesta expandida y con más detalle
     */
    function detectarDetalle(clean) {
        if (!clean) return false;
        return /mas detalle|con detalle|mas largo|a fondo|extiendete|amplia|profund|explicame bien|al detalle|detallad/.test(clean);
    }

    /**
     * Explicador de diagramas y gráficos de la pantalla activa (Corto y preciso por defecto)
     */
    function explicarDiagrama(prompt, ctx) {
        const clean = normalizarAudio(prompt);
        const isDetallado = detectarDetalle(clean);
        const vid = ctx.activeSectionId || 'view-dashboard';
        const total = ctx.totalPersonal || 200;

        const pideArea = /area|areas|distribucion por area/.test(clean);
        const pideSede = /sede|sedes|personal por sede|base|bases/.test(clean);
        const pideCargo = /cargo|cargos|especialidad|especialidades|puesto|puestos/.test(clean);
        const pideMatriz = /matriz|densidad|calor|heatmap/.test(clean);
        const pideCapacidad = /capacidad|ocupacion/.test(clean);

        // 1. Diagrama específico de Áreas
        if (pideArea) {
            const a1 = ctx.topArea;
            const ca1 = ctx.topAreaCount;
            const pct1 = Math.round((ca1 / total) * 100);
            const a2 = ctx.areasOrdenadas[1] || '';
            const ca2 = ctx.conteoAreas[a2] || 0;
            const pct2 = Math.round((ca2 / total) * 100);

            if (isDetallado) {
                const a3 = ctx.areasOrdenadas[2] || '';
                const ca3 = ctx.conteoAreas[a3] || 0;
                return {
                    handled: true,
                    reply: `En el diagrama de áreas veo que ${a1} concentra la mayor dotación con ${ca1} colaboradores (${pct1}%), seguida de ${a2} con ${ca2} (${pct2}%) y ${a3} con ${ca3}. Estas tres áreas abarcan más del ${pct1 + pct2}% del despliegue municipal.`,
                    action: { type: 'navigate', target: 'view-dashboard' }
                };
            }
            return {
                handled: true,
                reply: `En el diagrama de áreas veo que ${a1} lidera con ${ca1} colaboradores (${pct1}%), seguida de ${a2} con ${ca2}.`,
                action: { type: 'navigate', target: 'view-dashboard' }
            };
        }

        // 2. Diagrama específico de Sedes
        if (pideSede) {
            const s1 = ctx.topSede;
            const cs1 = ctx.topSedeCount;
            const spct1 = Math.round((cs1 / total) * 100);
            const s2 = ctx.sedesOrdenadas[1] || '';
            const cs2 = ctx.conteoSedes[s2] || 0;

            if (isDetallado) {
                const s3 = ctx.sedesOrdenadas[2] || '';
                const cs3 = ctx.conteoSedes[s3] || 0;
                return {
                    handled: true,
                    reply: `En el diagrama de sedes veo que ${s1} alberga la mayor fuerza operativa con ${cs1} efectivos (${spct1}%), seguida de ${s2} con ${cs2} y ${s3} con ${cs3}. El resto de colaboradores se distribuye en las demás sedes municipales.`,
                    action: { type: 'navigate', target: 'view-dashboard' }
                };
            }
            return {
                handled: true,
                reply: `En el diagrama de sedes veo que la sede principal es ${s1} con ${cs1} colaboradores, concentrando el ${spct1}% del total.`,
                action: { type: 'navigate', target: 'view-dashboard' }
            };
        }

        // 3. Diagrama específico de Cargos
        if (pideCargo) {
            const cr1 = ctx.topCargo;
            const ccr1 = ctx.topCargoCount;
            const crpct1 = Math.round((ccr1 / total) * 100);
            const cr2 = ctx.cargosOrdenados[1] || '';
            const ccr2 = ctx.conteoCargos[cr2] || 0;

            if (isDetallado) {
                const cr3 = ctx.cargosOrdenados[2] || '';
                const ccr3 = ctx.conteoCargos[cr3] || 0;
                return {
                    handled: true,
                    reply: `En el gráfico de cargos top 10 veo que el rol predominante es ${cr1} con ${ccr1} plazas (${crpct1}%), seguido por ${cr2} con ${ccr2} y ${cr3} con ${ccr3}. La dotación está fuertemente focalizada en funciones operativas de calle.`,
                    action: { type: 'navigate', target: 'view-analiticas' }
                };
            }
            return {
                handled: true,
                reply: `En el diagrama de cargos veo que la función con mayor personal es ${cr1} con ${ccr1} efectivos (${crpct1}%), seguida de ${cr2}.`,
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        // 4. Matriz de Densidad
        if (pideMatriz) {
            if (isDetallado) {
                return {
                    handled: true,
                    reply: `En la matriz de densidad veo la distribución cruzada de cada área en las cinco sedes distritales. El núcleo principal de operaciones físicas se encuentra en ${ctx.topSede} y ${ctx.topArea}.`,
                    action: { type: 'navigate', target: 'view-analiticas' }
                };
            }
            return {
                handled: true,
                reply: `En la matriz de densidad veo el cruce entre áreas y sedes físicas, con mayor concentración en ${ctx.topSede}.`,
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        // 5. Capacidad
        if (pideCapacidad) {
            return {
                handled: true,
                reply: `En el panel de capacidad veo el porcentaje de dotación ocupada en cada una de las sedes distritales respecto a su cupo operativo.`,
                action: { type: 'navigate', target: 'view-dashboard' }
            };
        }

        // 6. Consulta genérica según la vista activa
        if (vid === 'view-analiticas') {
            const cr1 = ctx.topCargo;
            const ccr1 = ctx.topCargoCount;
            if (isDetallado) {
                return {
                    handled: true,
                    reply: `En este módulo analítico veo el ranking de cargos liderado por ${cr1} con ${ccr1} plazas y la matriz de distribución que refleja dónde labora el personal de cada área.`,
                    action: { type: 'none' }
                };
            }
            return {
                handled: true,
                reply: `En este diagrama de analíticas veo que el cargo principal es ${cr1} con ${ccr1} plazas, cruzado con la matriz municipal de sedes.`,
                action: { type: 'none' }
            };
        }

        if (vid === 'view-finanzas') {
            const fin = leerDatosFinanzas();
            if (isDetallado) {
                return {
                    handled: true,
                    reply: `En este panel financiero veo un presupuesto anual de ${fin.presupuesto}, una ejecución acumulada de ${fin.ejecutado} al 41.1% y un saldo disponible en caja de ${fin.saldo}.`,
                    action: { type: 'none' }
                };
            }
            return {
                handled: true,
                reply: `En este balance presupuestal veo un presupuesto de ${fin.presupuesto}, ${fin.ejecutado} ejecutado y ${fin.saldo} de saldo disponible.`,
                action: { type: 'none' }
            };
        }

        if (vid === 'view-ubicaciones') {
            return {
                handled: true,
                reply: `En el visor geoespacial veo las sedes distritales y dependencias municipales mapeadas.`,
                action: { type: 'none' }
            };
        }

        if (vid === 'view-personal') {
            return {
                handled: true,
                reply: `En la tabla veo el directorio completo de los ${total} colaboradores registrados con su sede, área y cargo.`,
                action: { type: 'none' }
            };
        }

        // Por defecto: Centro de Mando General
        const topA = ctx.topArea;
        const cA = ctx.topAreaCount;
        const topS = ctx.topSede;
        const cS = ctx.topSedeCount;

        if (isDetallado) {
            const pctA = Math.round((cA / total) * 100);
            const pctS = Math.round((cS / total) * 100);
            return {
                handled: true,
                reply: `En los diagramas del Centro de Mando veo que ${topA} concentra el mayor personal con ${cA} colaboradores (${pctA}%), mientras que la sede principal es ${topS} con ${cS} efectivos (${pctS}%). La dotación general cuenta con 100% de disponibilidad.`,
                action: { type: 'none' }
            };
        }

        return {
            handled: true,
            reply: `En este diagrama veo que el área líder es ${topA} con ${cA} colaboradores y la sede con más personal es ${topS} con ${cS} efectivos.`,
            action: { type: 'none' }
        };
    }

    /**
     * Guía Interactiva, Tutoría Pedagógica y Modo Curioso (0ms de latencia)
     * Responde a cualquier persona sin conocimiento técnico o municipal:
     * - Enseña conceptos básicos de forma súper sencilla y con metáforas cotidianas.
     * - Responde dudas de novatos (miedo a equivocarse, primeros pasos, por dónde empezar).
     * - Es curioso: hace preguntas de seguimiento para invitar al usuario a la acción.
     * - Responde cómo usar, para qué sirve y dónde ver cada cosa.
     */
    function responderGuiaSistema(prompt, ctx) {
        const clean = normalizarAudio(prompt);
        const vid = ctx.activeSectionId || 'view-dashboard';

        // =========================================================================
        // 0. SALUDOS AMABLES Y RECEPCIÓN CON PREGUNTA CURIOSA
        // =========================================================================
        if (/^(?:hola|buenos dias|buenas tardes|buenas noches|que tal|como estas|saludos|hey|alo)$/.test(clean)) {
            return {
                handled: true,
                reply: `¡Hola! Soy tu Copiloto C3. Estoy aquí para guiarte en todo el sistema y resolver tus dudas sin complicaciones. ¿Te gustaría que te muestre el mapa distrital de sedes o prefieres ver la lista de trabajadores?`,
                action: { type: 'none' }
            };
        }

        // =========================================================================
        // 1. PRIMEROS PASOS / ORIENTACIÓN PARA PERSONAS SIN CONOCIMIENTO
        // "¿Qué es esto?", "¿Qué hago aquí?", "¿Por dónde empiezo?", "Estoy perdido", "No entiendo nada"
        // =========================================================================
        if (/que\s+es\s+esto|que\s+es\s+esta\s+pagina|que\s+sistema\s+es\s+este|de\s+que\s+trata|para\s+que\s+es\s+esta\s+pagina|explicame\s+que\s+es\s+esto/.test(clean)) {
            return {
                handled: true,
                reply: `Este es el Centro de Mando Municipal. Aquí puedes supervisar a los ${ctx.totalPersonal} trabajadores, ver en qué sede están ubicados y vigilar el presupuesto. ¿Quieres que te muestre la lista de trabajadores o prefieres ver las sedes en el mapa?`,
                action: { type: 'none' }
            };
        }

        if (/no\s+entiendo\s+nada|estoy\s+perdido|no\s+se\s+nada|ayudame|ayuda|que\s+hago\s+aca|que\s+hago\s+aqui|por\s+donde\s+empiezo|como\s+empiezo|que\s+tengo\s+que\s+ver\s+primero|explicame\s+con\s+manzanitas|explicame\s+sencillo|ensename\s+a\s+usarlo|ensename/.test(clean)) {
            return {
                handled: true,
                reply: `No te preocupes, es muy sencillo. Lo fundamental son 3 cosas: los trabajadores, las sedes en el mapa y el presupuesto. Te sugiero empezar viendo las sedes municipales o el módulo de finanzas. ¿Te abro el mapa distrital ahora mismo?`,
                action: { type: 'none' }
            };
        }

        if (/quien\s+eres|quien\s+eres\s+tu|que\s+puedes\s+hacer|que\s+te\s+puedo\s+pedir|que\s+puedo\s+hacer\s+aqui|en\s+que\s+me\s+puedes\s+ayudar|para\s+que\s+sirves/.test(clean)) {
            return {
                handled: true,
                reply: `Soy tu Copiloto C3. Puedes pedirme buscar trabajadores por nombre o DNI, explicarte diagramas, filtrar áreas o llevarte a cualquier pantalla. ¿Hay algún colaborador que quieras buscar hoy o prefieres ver el presupuesto?`,
                action: { type: 'none' }
            };
        }

        // =========================================================================
        // 2. DICCIONARIO PEDAGÓGICO DE TÉRMINOS (EXPLICADOS FÁCIL)
        // "¿Qué es un KPI?", "¿Qué es dotación?", "¿Qué es padrón?", "¿Qué es sede?", etc.
        // =========================================================================
        if (/que\s+es\s+(?:un\s+)?kpi|que\s+significa\s+kpi/.test(clean)) {
            return {
                handled: true,
                reply: `Un KPI es como el tablero de un carro: te muestra con un solo número cómo va el municipio, por ejemplo cuántos trabajadores tenemos o cuánto dinero nos queda. ¿Te gustaría que te explique las tarjetas de la pantalla principal?`,
                action: { type: 'none' }
            };
        }

        if (/que\s+es\s+dotacion|que\s+significa\s+dotacion/.test(clean)) {
            return {
                handled: true,
                reply: `Dotación es simplemente la cantidad de personas o trabajadores asignados a un lugar. Por ejemplo, tu área con mayor dotación es ${ctx.topArea} con ${ctx.topAreaCount} trabajadores. ¿Quieres ver quiénes trabajan en ella?`,
                action: { type: 'none' }
            };
        }

        if (/que\s+es\s+(?:el\s+)?padron|que\s+significa\s+padron/.test(clean)) {
            return {
                handled: true,
                reply: `El padrón es la lista oficial donde están registrados todos los trabajadores con su cargo, sede y DNI. Tenemos ${ctx.totalPersonal} colaboradores en total. ¿Quieres que te abra el directorio para ver la lista?`,
                action: { type: 'show_all_personal' }
            };
        }

        if (/que\s+es\s+una\s+sede|que\s+son\s+las\s+sedes/.test(clean)) {
            return {
                handled: true,
                reply: `Las sedes son los locales físicos donde labora el personal, como la Base Central o el Palacio Municipal. Tenemos ${Object.keys(ctx.conteoSedes).length} sedes registradas. ¿Te gustaría verlas ubicadas en el mapa satelital?`,
                action: { type: 'navigate', target: 'view-ubicaciones' }
            };
        }

        if (/que\s+significan\s+los\s+colores|por\s+que\s+hay\s+(?:color\s+)?(?:rojo|verde|ambar)/.test(clean)) {
            return {
                handled: true,
                reply: `El verde indica metas cumplidas y presupuesto disponible, mientras que el ámbar o rojo alerta sobre áreas que requieren mayor atención o recursos. ¿Qué cifra o color te llama la atención en la pantalla?`,
                action: { type: 'none' }
            };
        }

        // =========================================================================
        // 3. PREGUNTAS PRÁCTICAS Y MIEDO A EQUIVOCARSE
        // "¿Qué pasa si me equivoco?", "¿Puedo borrar algo?", "¿Puedo imprimir?", etc.
        // =========================================================================
        if (/que\s+pasa\s+si\s+me\s+equivoco|puedo\s+borrar\s+algo|se\s+puede\s+romper|pasa\s+algo\s+si\s+toco/.test(clean)) {
            return {
                handled: true,
                reply: `Tranquilo, no puedes romper nada. El sistema tiene una bitácora de auditoría que guarda un historial de cada movimiento para que todo esté protegido. ¿Quieres que te enseñe cómo registrar a alguien sin miedo?`,
                action: { type: 'none' }
            };
        }

        if (/como\s+busco\s+a\s+alguien\s+si\s+no\s+se\s+su\s+dni|no\s+se\s+el\s+dni/.test(clean)) {
            return {
                handled: true,
                reply: `No necesitas saber su DNI, sólo dime su nombre en voz alta, por ejemplo: 'dónde trabaja Patricia Vargas', y yo te lo busco al instante. ¿Quieres probar buscando a algún trabajador ahora mismo?`,
                action: { type: 'navigate', target: 'view-personal' }
            };
        }

        if (/puedo\s+imprimir|puedo\s+descargar|se\s+puede\s+guardar|como\s+lo\s+guardo|descargar\s+en\s+excel/.test(clean)) {
            return {
                handled: true,
                reply: `¡Sí! En la tabla de Personal tienes un botón verde que dice 'Exportar CSV' para descargar la lista completa y abrirla en Excel. Te llevo a la tabla para que lo veas. ¿Quieres que te muestre cómo usarlo?`,
                action: { type: 'navigate', target: 'view-personal' }
            };
        }

        if (/quien\s+es\s+el\s+jefe|quien\s+manda|quien\s+dirige/.test(clean)) {
            return {
                handled: true,
                reply: `La dirección general la ejercen la Alcaldía y la Gerencia Municipal, seguidas por las subgerencias de cada área operativa. ¿Te gustaría ver el ranking de cargos en Analíticas?`,
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        if (/donde\s+veo\s+(?:los\s+sueldos|la\s+plata|el\s+dinero)|cuanto\s+dinero\s+hay/.test(clean)) {
            return {
                handled: true,
                reply: `Todo el dinero, los gastos ejecutados y el saldo en caja se supervisan en Finanzas. Te abro la pantalla ahora mismo. ¿Quieres saber cuánto dinero queda disponible en caja?`,
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        // =========================================================================
        // 4. RECOMENDACIONES PROACTIVAS Y CURIOSIDAD ("¿Qué me recomiendas hacer?")
        // =========================================================================
        if (/que\s+me\s+recomiendas|que\s+puedo\s+hacer|sorprendeme|dame\s+un\s+consejo|que\s+hacemos/.test(clean)) {
            return {
                handled: true,
                reply: `Te recomiendo revisar ${ctx.topArea}, que concentra la mayor fuerza operativa (${ctx.topAreaCount} personas), y luego comprobar si tienen saldo en Finanzas. ¿Te gustaría que vayamos primero a las analíticas o a finanzas?`,
                action: { type: 'none' }
            };
        }

        if (/dame\s+un\s+tour|hazme\s+un\s+tour|recorrido|guiame|paseo|recorrido\s+guiado/.test(clean)) {
            return {
                handled: true,
                reply: `¡Excelente idea! Empecemos por el Directorio de Personal para que conozcas al equipo, luego el Mapa de Sedes y al final Finanzas. Te llevo ahora mismo al Directorio. ¿Estás listo?`,
                action: { type: 'navigate', target: 'view-personal' }
            };
        }

        // =========================================================================
        // 5. RESPUESTAS A PREGUNTAS DE SEGUIMIENTO (Si el usuario responde a la pregunta curiosa previa)
        // =========================================================================
        if (/^(?:el\s+mapa|ver\s+el\s+mapa|muestrame\s+el\s+mapa|las\s+sedes|vamos\s+al\s+mapa)$/.test(clean)) {
            return {
                handled: true,
                reply: `Aquí tienes el Centro Geoespacial con las ${Object.keys(ctx.conteoSedes).length} bases mapeadas y los 3 sectores de patrullaje. ¿Te gustaría que te muestre los efectivos de seguridad o los de limpieza?`,
                action: { type: 'navigate', target: 'view-ubicaciones' }
            };
        }

        if (/^(?:el\s+personal|los\s+trabajadores|la\s+lista|vamos\s+al\s+personal|ver\s+el\s+personal)$/.test(clean)) {
            return {
                handled: true,
                reply: `Mostrando el directorio con los ${ctx.totalPersonal} colaboradores. ¿Buscas a alguien de Seguridad Ciudadana o de Limpieza Pública?`,
                action: { type: 'show_all_personal' }
            };
        }

        if (/^(?:el\s+presupuesto|las\s+finanzas|vamos\s+a\s+finanzas|ver\s+finanzas|dinero)$/.test(clean)) {
            const fin = leerDatosFinanzas();
            return {
                handled: true,
                reply: `Abriendo Finanzas. Presupuesto anual: ${fin.presupuesto}, con ${fin.saldo} disponibles en caja. ¿Quieres revisar la lista de gastos recientes?`,
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        if (/^(?:las\s+analiticas|los\s+graficos|los\s+diagramas|vamos\s+a\s+analiticas)$/.test(clean)) {
            return {
                handled: true,
                reply: `Abriendo Analíticas. Aquí ves el ranking de cargos y la matriz de sedes. ¿Quieres que te explique algún gráfico en particular?`,
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        if (/^(?:si|claro|por\s+favor|dale|de\s+acuerdo|adelante)$/.test(clean)) {
            if (vid === 'view-personal') {
                return {
                    handled: true,
                    reply: `¡Perfecto! Escribe un DNI o nombre en el buscador superior, o pídeme por voz el colaborador que deseas encontrar. ¿A quién buscamos primero?`,
                    action: { type: 'none' }
                };
            }
            if (vid === 'view-ubicaciones') {
                return {
                    handled: true,
                    reply: `Genial. Puedes hacer clic en cualquier base del mapa para ver a sus trabajadores. ¿Quieres filtrar por personal de seguridad o limpieza?`,
                    action: { type: 'none' }
                };
            }
            if (vid === 'view-finanzas') {
                const fin = leerDatosFinanzas();
                return {
                    handled: true,
                    reply: `Tu presupuesto anual es de ${fin.presupuesto} y el saldo disponible es de ${fin.saldo}. ¿Te gustaría que volvamos al Centro de Mando?`,
                    action: { type: 'none' }
                };
            }
            return {
                handled: true,
                reply: `¡Listo! Te llevo al mapa de sedes municipales para empezar a explorar.`,
                action: { type: 'navigate', target: 'view-ubicaciones' }
            };
        }

        // --- A. PREGUNTAS "¿DÓNDE PUEDO VER...?" ---
        if (/donde\s+(?:puedo\s+ver|veo|esta|encuentro|ubico|miro)/.test(clean)) {
            if (/presupuesto|gasto|gastos|saldo|dinero|finanza|ejecucion/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el módulo de Finanzas. Te abro la vista ahora mismo. ¿Quieres revisar cuánto presupuesto nos queda?',
                    action: { type: 'navigate', target: 'view-finanzas' }
                };
            }
            if (/mapa|sede|sedes|base|bases|ubicaci|sector|sectores|cuadrante/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el Centro Geoespacial. Desplegando el mapa de sedes municipales. ¿Quieres explorar el Sector 1 o el Sector 2?',
                    action: { type: 'navigate', target: 'view-ubicaciones' }
                };
            }
            if (/personal|trabajador|trabajadores|colaborador|colaboradores|empleado|nomina|todos los que trabajan/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el Directorio de Personal Municipal. Mostrando todos los colaboradores. ¿Buscas a alguna persona en particular?',
                    action: { type: 'show_all_personal' }
                };
            }
            if (/grafic|diagrama|analitica|cargo|cargos|matriz|calor|estadistic/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En la sección de Analíticas de Dotación y Especialidades. ¿Te gustaría que te explique el gráfico de cargos?',
                    action: { type: 'navigate', target: 'view-analiticas' }
                };
            }
            if (/historial|auditoria|cambio|cambios|evento|bitacora/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el módulo de Historial y Auditoría Central. ¿Quieres ver los últimos cambios registrados?',
                    action: { type: 'navigate', target: 'view-historial' }
                };
            }
            if (/notificacion|notificaciones|aviso|avisos|alerta/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En la campana en la barra superior derecha. Abriendo notificaciones. ¿Tienes alguna duda sobre las alertas?',
                    action: { type: 'open_notifications' }
                };
            }
            if (/editor|builder|personalizar dashboard|crear grafico/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el Editor de Dashboard. Te dirijo al builder. ¿Quieres reorganizar algún panel?',
                    action: { type: 'navigate_builder' }
                };
            }
        }

        // --- B. PREGUNTAS "¿PARA QUÉ SIRVE...?" ---
        if (/para que\s+(?:sirve|es)/.test(clean)) {
            if (/editor|builder|editar dashboard/.test(clean)) {
                return {
                    handled: true,
                    reply: 'El Editor sirve para cambiar tipos de diagramas, reorganizar paneles y personalizar métricas visuales. ¿Quieres ir al builder a probarlo?',
                    action: { type: 'none' }
                };
            }
            if (/matriz|densidad|calor|heatmap/.test(clean)) {
                return {
                    handled: true,
                    reply: 'La Matriz de Asignación sirve para ver cuántos colaboradores de cada área están asignados físicamente a cada sede. ¿Quieres verla en Analíticas?',
                    action: { type: 'navigate', target: 'view-analiticas' }
                };
            }
            if (/mapa|geoespacial|ubicaci/.test(clean)) {
                return {
                    handled: true,
                    reply: 'El Centro Geoespacial sirve para monitorear la ubicación satelital de las bases y los cuadrantes distritales. ¿Te gustaría abrirlo ahora?',
                    action: { type: 'navigate', target: 'view-ubicaciones' }
                };
            }
            if (/finanzas|presupuesto/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Sirve para supervisar la ejecución presupuestal anual, saldo disponible y balance de egresos. ¿Quieres consultar cuánto saldo queda?',
                    action: { type: 'navigate', target: 'view-finanzas' }
                };
            }
            if (/historial|auditoria/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Sirve para auditar cronológicamente cada alta, cambio o eliminación realizada en el padrón. ¿Te abro el historial?',
                    action: { type: 'navigate', target: 'view-historial' }
                };
            }
            if (/sincronizar|actualizar padron/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Sirve para recargar en vivo los datos del padrón y refrescar todos los diagramas al instante. ¿Quieres que lo sincronice ahora?',
                    action: { type: 'none' }
                };
            }
            if (/asistente|voz|comando c3/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Sirvo para responder preguntas del personal, explicar diagramas, filtrar datos y guiarte en el uso del sistema. ¿En qué te puedo ayudar hoy?',
                    action: { type: 'none' }
                };
            }
            if (/esta opcion|este boton|esta pantalla|esta vista|esto/.test(clean)) {
                if (vid === 'view-analiticas') {
                    return {
                        handled: true,
                        reply: 'Esta vista sirve para evaluar la jerarquía de cargos y la concentración de áreas en sedes distritales. ¿Quieres que te explique algún gráfico?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-personal') {
                    return {
                        handled: true,
                        reply: 'Esta sección sirve para consultar, buscar y gestionar la ficha de cada colaborador del padrón. ¿Quieres buscar a alguien?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-ubicaciones') {
                    return {
                        handled: true,
                        reply: 'Esta vista sirve para visualizar la distribución de personal en las distintas sedes municipales. ¿Quieres explorar alguna sede?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-finanzas') {
                    return {
                        handled: true,
                        reply: 'Esta pantalla sirve para auditar el presupuesto, gastos ejecutados y balance de caja. ¿Quieres revisar los gastos?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-historial') {
                    return {
                        handled: true,
                        reply: 'Esta vista sirve para garantizar la trazabilidad de cualquier modificación en el padrón. ¿Quieres ver los últimos eventos?',
                        action: { type: 'none' }
                    };
                }
                return {
                    handled: true,
                    reply: 'Esta pantalla principal sirve para supervisar los indicadores clave y la dotación general en tiempo real. ¿Qué indicador te gustaría ver primero?',
                    action: { type: 'none' }
                };
            }
        }

        // --- C. PREGUNTAS "¿CÓMO USO... / CÓMO SE USA...?" ---
        if (/como\s+(?:uso|se\s+usa|utilizo|hago|funciona)/.test(clean)) {
            if (/buscar|buscador|busco/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Escribe el DNI o nombre en la barra superior, o simplemente pídeme por voz el colaborador que deseas encontrar. ¿A quién buscamos?',
                    action: { type: 'navigate', target: 'view-personal' }
                };
            }
            if (/mapa|geolocalizacion/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Haz clic en cualquier base para ver su personal, o filtra por seguridad o limpieza con los botones flotantes. ¿Quieres probarlo en el mapa?',
                    action: { type: 'navigate', target: 'view-ubicaciones' }
                };
            }
            if (/nuevo personal|registrar|agregar colaborador/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Pulsa el botón Nuevo Personal o dímelo por voz para abrir el formulario y registrar los datos. ¿Quieres que lo abra ahora?',
                    action: { type: 'new_personal' }
                };
            }
            if (/exportar|csv|descargar/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Usa el botón verde Exportar CSV en el Directorio o Historial para descargar la tabla en Excel. ¿Quieres ir al Directorio?',
                    action: { type: 'navigate', target: 'view-personal' }
                };
            }
            if (/tema|modo oscuro|modo claro|colores/.test(clean)) {
                return {
                    handled: true,
                    reply: 'Haz clic en el ícono de sol o luna en la cabecera, o pídeme por voz activar el modo oscuro. ¿Prefieres tema claro u oscuro?',
                    action: { type: 'theme', target: 'toggle' }
                };
            }
            if (/editor|builder/.test(clean)) {
                return {
                    handled: true,
                    reply: 'En el Builder puedes cambiar los tipos de gráfico con la barra superior y arrastrar los paneles para ordenarlos. ¿Te gustaría entrar al Builder?',
                    action: { type: 'navigate_builder' }
                };
            }
            if (/esta opcion|esta pantalla|esta vista|aca|aqui/.test(clean)) {
                if (vid === 'view-personal') {
                    return {
                        handled: true,
                        reply: 'En esta tabla puedes buscar por DNI o nombre, filtrar por sede y área con las listas, o pulsar Nuevo Personal. ¿Buscas a algún colaborador en especial?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-analiticas') {
                    return {
                        handled: true,
                        reply: 'Puedes explorar los cargos más numerosos en el gráfico superior y revisar la matriz de asignación por sedes abajo. ¿Quieres que te explique algún gráfico?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-ubicaciones') {
                    return {
                        handled: true,
                        reply: 'Puedes interactuar con el mapa, alternar los sectores 1, 2 y 3, o filtrar efectivos de seguridad y limpieza. ¿Qué sector te gustaría revisar?',
                        action: { type: 'none' }
                    };
                }
                if (vid === 'view-finanzas') {
                    return {
                        handled: true,
                        reply: 'Puedes auditar las tarjetas KPI de presupuesto y revisar la lista de egresos operativos por fecha. ¿Quieres ver el saldo en caja?',
                        action: { type: 'none' }
                    };
                }
                return {
                    handled: true,
                    reply: 'Puedes observar los KPIs principales, interactuar con los diagramas de áreas y sedes, o pulsar Actualizar Padrón. ¿Qué te llama más la atención?',
                    action: { type: 'none' }
                };
            }
        }

        return { handled: false };
    }

    /**
     * Extrae múltiples áreas solicitadas o mencionadas por el usuario (0ms de latencia)
     * Soporta peticiones genéricas ("más de un área", "varias áreas", "dos áreas", "tres áreas")
     * y menciones explícitas de múltiples áreas ("seguridad ciudadana y limpieza pública").
     */
    function extraerAreasSolicitadas(prompt, ctx) {
        const clean = normalizarAudio(prompt);
        if (!clean || !ctx || !ctx.conteoAreas) return null;

        // No interceptar consultas de presupuesto, finanzas, gastos o balance como áreas de personal
        if (/(?:presupuesto|finanza|finanzas|gasto|gastos|saldo|caja|egreso|egresos)/.test(clean) &&
            !/(?:quien\s+trabaja|quienes\s+trabajan|personal\s+de|trabajadores\s+de|oficina\s+de\s+planeamiento|oficina\s+de\s+administracion)/.test(clean)) {
            return null;
        }

        const todasAreas = Object.keys(ctx.conteoAreas);
        if (todasAreas.length === 0) return null;

        // A. Peticiones genéricas o cuantitativas de múltiples áreas
        // Ej: "muéstrame más de un área", "más de una área", "varias áreas", "dos áreas", "tres áreas"
        const esMultiGenerico = /(?:mas de\s+(?:un|una)\s+area|varias\s+areas|distintas\s+areas|multiples\s+areas|diferentes\s+areas|algunas\s+areas)/.test(clean);
        const matchNum = clean.match(/(?:(?:mostrar|muestrame|ver|filtra|pon)\s+)?([2-9]|dos|tres|cuatro|cinco)\s+areas/);

        if (esMultiGenerico || matchNum) {
            let cantidad = 2; // Por defecto: más de un área = 2 áreas
            if (matchNum) {
                const numStr = matchNum[1];
                if (numStr === 'dos' || numStr === '2') cantidad = 2;
                else if (numStr === 'tres' || numStr === '3') cantidad = 3;
                else if (numStr === 'cuatro' || numStr === '4') cantidad = 4;
                else if (numStr === 'cinco' || numStr === '5') cantidad = 5;
                else {
                    const parsed = parseInt(numStr, 10);
                    if (!isNaN(parsed) && parsed >= 2) cantidad = Math.min(parsed, 5);
                }
            }

            const seleccionadas = (ctx.areasOrdenadas && ctx.areasOrdenadas.length > 0)
                ? ctx.areasOrdenadas.slice(0, Math.min(cantidad, ctx.areasOrdenadas.length))
                : todasAreas.slice(0, Math.min(cantidad, todasAreas.length));

            let totalColaboradores = 0;
            seleccionadas.forEach(a => { totalColaboradores += (ctx.conteoAreas[a] || 0); });

            return {
                areas: seleccionadas,
                total: totalColaboradores,
                esGenerico: true
            };
        }

        // B. Mención explícita de nombres de áreas en la consulta del usuario
        const encontradas = [];
        for (const areaName of todasAreas) {
            const areaNorm = normalizarAudio(areaName);
            const tokens = areaNorm.split(/\s+/).filter(w => w.length >= 4 && !['area', 'unidad', 'oficina', 'gerencia', 'subgerencia', 'direccion', 'servicio', 'presupuesto', 'finanza', 'finanzas', 'gastos'].includes(w));
            
            const coincideExacto = clean.includes(areaNorm);
            const coincideTokens = tokens.length > 0 && tokens.some(t => clean.includes(t));

            if (coincideExacto || coincideTokens) {
                if (!encontradas.includes(areaName)) {
                    encontradas.push(areaName);
                }
            }
        }

        if (encontradas.length >= 2) {
            let totalColaboradores = 0;
            encontradas.forEach(a => { totalColaboradores += (ctx.conteoAreas[a] || 0); });

            return {
                areas: encontradas,
                total: totalColaboradores,
                esGenerico: false
            };
        }

        return null;
    }

    /**
     * Búsqueda Inteligente y Detallada de Colaboradores (Nivel 1 — 0ms de latencia)
     * Responde preguntas específicas sobre cualquier colaborador (área, sede, cargo, DNI, etc.)
     * y filtra la tabla en pantalla inmediatamente para todos los 200 colaboradores.
     */
    function buscarColaboradorInteligente(prompt, ctx) {
        if (!ctx || !ctx.personal || ctx.personal.length === 0) {
            return { handled: false };
        }

        const clean = normalizarAudio(prompt);
        if (!clean || clean.length < 3) return { handled: false };
        if (esComandoMostrarTodos(clean)) return { handled: false };
        if (/(?:presupuesto|finanza|finanzas|gasto|gastos|saldo|caja|egreso|egresos)/.test(clean) &&
            !/(?:quien\s+trabaja|quienes\s+trabajan|personal\s+de|trabajadores\s+de|oficina\s+de\s+planeamiento|oficina\s+de\s+administracion)/.test(clean)) {
            return { handled: false };
        }

        const personal = ctx.personal;

        // 1. Búsqueda por número de DNI (7 a 8 dígitos)
        const dniMatch = clean.match(/\b\d{7,8}\b/);
        if (dniMatch) {
            const dniBuscado = dniMatch[0];
            const encontrado = personal.find(p => (p['DNI'] || '').toString().trim() === dniBuscado);
            if (encontrado) {
                const nom = (encontrado['NOMBRES Y APELLIDOS'] || encontrado['NOMBRE'] || 'El colaborador').trim();
                const area = (encontrado['AREA'] || encontrado['ÁREA'] || 'Área no especificada').trim();
                const sede = (encontrado['SEDE'] || 'Sede no especificada').trim();
                const cargo = (encontrado['CARGO'] || 'Cargo no especificado').trim();

                const reply = `El DNI ${dniBuscado} corresponde a ${nom}. Pertenece al área de ${area}, en la sede ${sede}, con el cargo de ${cargo}.`;
                return {
                    handled: true,
                    reply,
                    action: { type: 'search_name', target: nom }
                };
            }
        }

        // 2. Búsqueda por Nombre y Apellidos de colaboradores
        let mejorCandidato = null;
        let mejorPuntuacion = 0;

        const promptWords = clean.split(/\s+/).filter(w => w.length >= 2);

        for (const p of personal) {
            const nomOriginal = (p['NOMBRES Y APELLIDOS'] || p['NOMBRE'] || '').toString().trim();
            if (!nomOriginal) continue;

            const nomClean = normalizarAudio(nomOriginal);
            const nomTokens = nomClean.split(/\s+/).filter(w => w.length >= 3);

            let score = 0;

            // Coincidencia exacta de la subcadena completa del nombre en la consulta
            if (clean.includes(nomClean)) {
                score = 1000;
            } else {
                // Coincidencia por tokens (ej. "ana cruz", "patricia vargas", etc.)
                let tokensEncontrados = 0;
                for (const token of nomTokens) {
                    if (promptWords.includes(token) || clean.includes(token)) {
                        tokensEncontrados++;
                    }
                }

                if (tokensEncontrados >= 2) {
                    score = (tokensEncontrados / nomTokens.length) * 100 + (tokensEncontrados * 20);
                } else if (tokensEncontrados === 1 && nomTokens.length <= 2 && nomTokens.some(t => t.length >= 5 && clean.includes(t))) {
                    score = 45;
                }
            }

            if (score > mejorPuntuacion) {
                mejorPuntuacion = score;
                mejorCandidato = p;
            }
        }

        // Si encontramos una coincidencia confiable (puntuación >= 60 o coincidencia completa)
        if (mejorCandidato && mejorPuntuacion >= 60) {
            const nom = (mejorCandidato['NOMBRES Y APELLIDOS'] || mejorCandidato['NOMBRE'] || '').trim();
            const area = (mejorCandidato['AREA'] || mejorCandidato['ÁREA'] || 'Área no especificada').trim();
            const sede = (mejorCandidato['SEDE'] || 'Sede no especificada').trim();
            const cargo = (mejorCandidato['CARGO'] || 'Cargo no especificado').trim();
            const dni = (mejorCandidato['DNI'] || '').toString().trim();

            let reply = '';

            // ¿Preguntó específicamente por el Área?
            if (/area|sector|departamento|oficina|unidad|pertence|pertenece|pertenec|a que pertenece|donde pertenece|en que pertenece/.test(clean)) {
                reply = `${nom} pertenece al área de ${area}, en la sede ${sede}, con el cargo de ${cargo} y DNI ${dni}.`;
            }
            // ¿Preguntó específicamente por el Cargo / Puesto?
            else if (/cargo|puesto|rol|funcion|funciones|que hace|a que se dedica|que puesto/.test(clean)) {
                reply = `${nom} tiene el cargo de ${cargo} en el área de ${area}, sede ${sede}, con DNI ${dni}.`;
            }
            // ¿Preguntó específicamente por la Sede / Ubicación?
            else if (/sede|donde trabaja|donde labora|lugar|ubicacion|base|donde esta/.test(clean)) {
                reply = `${nom} labora en la sede ${sede}, asignada al área de ${area} como ${cargo}, con DNI ${dni}.`;
            }
            // ¿Preguntó específicamente por el DNI / Documento?
            else if (/dni|documento|identificacion|identidad|numero/.test(clean)) {
                reply = `El DNI de ${nom} es ${dni}. Labora en el área de ${area}, sede ${sede}, como ${cargo}.`;
            }
            // Consulta general sobre la persona
            else {
                reply = `${nom} pertenece al área de ${area}, en la sede ${sede}, desempeñándose como ${cargo} con DNI ${dni}.`;
            }

            return {
                handled: true,
                reply,
                action: { type: 'search_name', target: nom }
            };
        }

        // 3. Consultas sobre quiénes trabajan en Áreas (Multi-Área o Área Única)
        const multiAreas = extraerAreasSolicitadas(prompt, ctx);
        if (multiAreas && multiAreas.areas.length >= 2) {
            const nombres = multiAreas.areas.join(' y ');
            const reply = `Mostrando ${multiAreas.areas.length} áreas: ${nombres}, con ${multiAreas.total} colaboradores en servicio.`;
            return {
                handled: true,
                reply,
                action: { type: 'filter_areas', targets: multiAreas.areas }
            };
        }

        if (/quien trabaja|quienes trabajan|quien labora|quienes laboran|quienes estan|personal de|trabajadores de|quien pertenece|mostrar area|muestrame el area/.test(clean)) {
            for (const [areaName, count] of Object.entries(ctx.conteoAreas || {})) {
                const areaNorm = normalizarAudio(areaName);
                const areaTokens = areaNorm.split(/\s+/).filter(w => w.length >= 4 && !['area', 'unidad', 'oficina', 'gerencia', 'subgerencia'].includes(w));
                const matchArea = areaTokens.some(t => clean.includes(t)) || clean.includes(areaNorm);

                if (matchArea) {
                    const lista = personal.filter(p => normalizarAudio(p['AREA'] || '') === areaNorm);
                    const ejemplos = lista.slice(0, 3).map(p => `${p['NOMBRES Y APELLIDOS']} (${p['CARGO']})`).join(', ');
                    const reply = `En el área de ${areaName} laboran ${lista.length} colaboradores, entre ellos: ${ejemplos}.`;
                    return {
                        handled: true,
                        reply,
                        action: { type: 'filter_areas', targets: [areaName] }
                    };
                }
            }
        }

        return { handled: false };
    }

    /**
     * Evaluador Instantáneo Nivel 1 (0ms de latencia, ejecución local inmediata sin lag)
     * Responde y acciona todos los botones, vistas, funciones y lecturas en pantalla sin esperar por la red.
     */
    function evaluarComandoInstantaneo(prompt, ctx) {
        const clean = normalizarAudio(prompt);

        // 0. -3 LECTURA DINÁMICA DE OPCIONES Y BOTONES EN PANTALLA
        if (/(?:que\s+opciones\s+hay|cuales\s+son\s+las\s+opciones|que\s+opciones\s+tengo|que\s+botones\s+hay|que\s+botones\s+tengo|leeme\s+las\s+opciones|dime\s+las\s+opciones|que\s+puedo\s+hacer\s*(?:aqui|aca|en\s+esta\s+pantalla)?|que\s+se\s+puede\s+hacer|que\s+funciones\s+hay|leeme\s+los\s+botones|opciones\s+disponibles)/.test(clean)) {
            return {
                handled: true,
                reply: leerOpcionesYBotones(ctx),
                action: { type: 'none' }
            };
        }

        // 0. -2 BOTONES ESPECÍFICOS DE ACCIÓN RÁPIDA
        // Exportar auditoría / historial a CSV
        if (/(?:exportar historial|descargar historial|auditoria a csv|historial a excel|exportar auditoria)/.test(clean)) {
            return {
                handled: true,
                reply: 'Exportando la bitácora de auditoría a archivo CSV.',
                action: { type: 'export_csv', target: 'historial' }
            };
        }

        // Recargar tabla de personal
        if (/(?:recargar tabla|actualizar tabla|refrescar tabla)/.test(clean)) {
            return {
                handled: true,
                reply: 'Recargando la tabla del padrón de personal.',
                action: { type: 'reload_table' }
            };
        }

        // Actualizar historial
        if (/(?:actualizar historial|sincronizar historial|recargar historial)/.test(clean)) {
            return {
                handled: true,
                reply: 'Sincronizando el registro de auditoría central.',
                action: { type: 'sync_historial' }
            };
        }

        // Marcar notificaciones como leídas
        if (/(?:marcar como leidas|limpiar notificaciones|borrar alertas)/.test(clean)) {
            return {
                handled: true,
                reply: 'Marcando todas las notificaciones como leídas.',
                action: { type: 'mark_notifications_read' }
            };
        }

        // Pantalla completa
        if (/(?:pantalla completa|fullscreen|pantalla entera|maximizar pantalla)/.test(clean)) {
            return {
                handled: true,
                reply: 'Alternando el modo pantalla completa.',
                action: { type: 'toggle_fullscreen' }
            };
        }

        // Cerrar sesión
        if (/(?:cerrar sesion|salir del sistema|desconectar)/.test(clean)) {
            return {
                handled: true,
                reply: 'Cerrando sesión de usuario de forma segura.',
                action: { type: 'logout' }
            };
        }

        // Filtros del mapa geoespacial
        if (/(?:bases? de seguridad|seguridad ciudadana en el mapa|bases de serenazgo)/.test(clean)) {
            return {
                handled: true,
                reply: 'Filtrando el mapa para mostrar exclusivamente bases de Seguridad Ciudadana.',
                action: { type: 'map_filter', target: 'SEGURIDAD CIUDADANA' }
            };
        }
        if (/(?:bases? de limpieza|limpieza publica en el mapa|bases de residuos)/.test(clean)) {
            return {
                handled: true,
                reply: 'Filtrando el mapa para mostrar las bases de Limpieza Pública.',
                action: { type: 'map_filter', target: 'LIMPIEZA PUBLICA' }
            };
        }
        if (/(?:bases? administrativas|personal administrativo en el mapa)/.test(clean)) {
            return {
                handled: true,
                reply: 'Filtrando el mapa para mostrar las bases administrativas.',
                action: { type: 'map_filter', target: 'ADMINISTRATIVO' }
            };
        }
        if (/(?:todas las bases|todas las sedes en el mapa|todo el personal en el mapa)/.test(clean)) {
            return {
                handled: true,
                reply: 'Mostrando todas las bases distritales en el mapa.',
                action: { type: 'map_filter', target: 'TODOS' }
            };
        }
        if (/(?:alternar sectores|mostrar sectores|activar sectores|ocultar sectores|cuadrantes distritales)/.test(clean)) {
            return {
                handled: true,
                reply: 'Alternando los polígonos de los Sectores distritales 1, 2 y 3.',
                action: { type: 'map_toggle_sectores' }
            };
        }
        if (/(?:marcar distrito|limite distrital|perimetro distrital|distrito carmen de la legua)/.test(clean)) {
            return {
                handled: true,
                reply: 'Marcando el perímetro del distrito en el mapa.',
                action: { type: 'map_toggle_distrito' }
            };
        }

        // 0. -1 DESCARGAR / EXPORTAR ARCHIVO EXCEL O CSV (0ms de latencia, comando directo Jarvis C3)
        if (/(?:descarg|export|bajar|guardar|sacar|generar)/.test(clean) && /(?:excel|csv|archivo|padron|planilla|tabla|datos)/.test(clean)) {
            return {
                handled: true,
                reply: 'Descargando el archivo de Excel con el padrón de colaboradores inmediatamente.',
                action: { type: 'export_csv' }
            };
        }

        // 0. -0.9 ASESORÍA Y RECOMENDACIONES ESTRATÉGICAS IA (Cualquier variedad de lenguaje natural)
        const pideRecomendacion = (
            /(?:recomiend|recomienda|recomendacion|sugier|sugiere|sugerencia|consejo|aconsej|asesor|que\s+(?:hago|hacemos)\s+(?:con|en)|que\s+opinas|como\s+optimiz|como\s+mejor|en\s+que\s+estamos\s+fallando|como\s+evitar\s+reversion|donde\s+recortar|estrategia)/.test(clean) &&
            /(?:presupuesto|gasto|finanza|caja|dinero|plata|fondos|partida|obras?|servicios?|reversion|inversion|saldo)/.test(clean)
        ) || /(?:que\s+me\s+recomiendas|que\s+sugieres|que\s+me\s+aconsejas|dame\s+(?:un\s+consejo|una\s+recomendacion)|como\s+optimizamos\s+el\s+gasto|que\s+opinion\s+tienes|sugiereme\s+algo)/.test(clean);

        if (pideRecomendacion) {
            const cardData = {
                titulo: 'Plan de Optimización y Mitigación Presupuestal 2026',
                badgeType: 'advisor',
                badgeLabel: '💡 Recomendación Estratégica IA',
                stats: [
                    { label: 'PIM 2026', val: 'S/. 47.20M', color: 'var(--accent-blue)' },
                    { label: 'Devengado', val: 'S/. 33.69M (71.4%)', color: '#10b981' },
                    { label: 'En Riesgo Reversión', val: 'S/. 1.84M', color: '#ef4444' }
                ],
                points: [
                    'Acelerar certificaciones en la partida 2.6 (Obras Públicas), actualmente rezagada con 54% de avance.',
                    'Optimizar S/. 1.5M desde servicios hacia obras para alcanzar la meta esperada del 81.7%.',
                    'Emitir las órdenes pendientes antes del cierre trimestral para evitar revertir 1.84M al Tesoro Público.'
                ],
                actions: [
                    { label: 'Ver Módulo Presupuesto', icon: 'fa-solid fa-receipt', target: 'view-finanzas' },
                    { label: 'Ver Trazabilidad SIAF', icon: 'fa-solid fa-network-wired', target: 'view-siga-siaf' }
                ]
            };
            return {
                handled: true,
                reply: 'Mi recomendación estratégica para el presupuesto 2026 es acelerar la certificación de obras públicas (partida 2.6), que se encuentra en un 54% de ejecución. Tenemos un saldo de 13 millones y medio de soles y un riesgo de reversión de 1.84 millones. Te sugiero reasignar recursos desde servicios y priorizar adjudicaciones de mantenimiento distrital.',
                card: cardData,
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        // 0. -0.8 ALERTAS DE RIESGO, SOBREGIRO, LIQUIDEZ Y REVERSIÓN
        const pideAlertaRiesgo = /(?:sobregiro|quedar(?:nos)?\s+sin\s+(?:plata|dinero|saldo)|sin\s+fondos|quiebra|peligro|riesgo|saldo\s+critico|alerta\s+(?:financiera|presupuestal|de\s+gasto)|reversion|revertir|perder\s+(?:plata|dinero|fondos|presupuesto))/.test(clean);

        if (pideAlertaRiesgo) {
            const cardData = {
                titulo: 'Auditoría de Liquidez & Riesgo de Reversión Fiscal',
                badgeType: 'warning',
                badgeLabel: '⚠️ Alerta Presupuestal & Reversión',
                stats: [
                    { label: 'Saldo en Caja', val: 'S/. 13.51M', color: '#10b981' },
                    { label: 'Avance Real', val: '71.4%', color: '#f59e0b' },
                    { label: 'Meta Esperada', val: '81.7%', color: '#ef4444' }
                ],
                points: [
                    'Liquidez Garantizada: No existe sobregiro; caja municipal cuenta con S/. 13,509,175.20 disponibles.',
                    'Alerta Crítica: Brecha de 10.3% respecto a la meta calendario MEF, con riesgo de revertir S/. 1.84 millones.',
                    'Medida Correctiva: Comprometer saldos en las gerencias de Obras y Desarrollo Urbano antes del 15 de diciembre.'
                ],
                actions: [
                    { label: 'Ver Trazabilidad SIAF', icon: 'fa-solid fa-network-wired', target: 'view-siga-siaf' },
                    { label: 'Ver Presupuesto & Gastos', icon: 'fa-solid fa-receipt', target: 'view-finanzas' }
                ]
            };
            return {
                handled: true,
                reply: 'No hay riesgo de sobregiro porque contamos con un saldo disponible de 13.51 millones de soles y alta liquidez. Sin embargo, la alerta principal es por subejecución: existe un riesgo de reversión de 1.84 millones al Tesoro Público si no se aceleran los compromisos de obras antes de fin de año.',
                card: cardData,
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        // 0. -0.7 PROVEEDORES CON MAYOR FACTURACIÓN & CONCENTRACIÓN DE GASTO
        const pideConcentracionProv = (
            /(?:proveedor|proveedores|contratista|contratistas|empresa|empresas)/.test(clean) &&
            /(?:mas\s+(?:cobran|facturan|ganan|contratan|venden|plata|dinero|se\s+lleva)|principal|principales|top|mayor|mayores|concentrad|concentracion)/.test(clean)
        );

        if (pideConcentracionProv) {
            const cardData = {
                titulo: 'Análisis de Proveedores & Concentración de Compras',
                badgeType: 'advisor',
                badgeLabel: '🏢 Padrón de Proveedores & RUC',
                stats: [
                    { label: 'Total Proveedores', val: '1,779', color: 'var(--accent-blue)' },
                    { label: 'Concentración Top 5', val: '22.4%', color: '#f59e0b' },
                    { label: 'Régimen', val: 'Validado RUC', color: '#10b981' }
                ],
                points: [
                    'Top 1: Consorcio Vial Carmen (Infraestructura y Pavimentación) con el mayor volumen adjudicado.',
                    'Top 2: Distribuidora Lima Este (Combustible y Suministros Operativos).',
                    'Recomendación: Ampliar la concurrencia de cotizaciones públicas para evitar dependencia en contratistas recurrentes.'
                ],
                actions: [
                    { label: 'Abrir Padrón de Proveedores', icon: 'fa-solid fa-building', target: 'view-siga-proveedores' },
                    { label: 'Ver Órdenes de Compra', icon: 'fa-solid fa-boxes-packing', target: 'view-siga-logistica' }
                ]
            };
            return {
                handled: true,
                reply: 'El padrón registra 1,779 proveedores activos. El mayor volumen de compras se concentra en Consorcio Vial y Distribuidora Lima Este, acumulando cerca del 22% de las contrataciones institucionales. Te recomiendo diversificar las cotizaciones para evitar concentración.',
                card: cardData,
                action: { type: 'navigate', target: 'view-siga-proveedores' }
            };
        }

        // 0. -0.6 RESUMEN EJECUTIVO FLASH (1 MINUTO)
        const pideResumenFlash = /(?:resumen\s+ejecutivo|informe\s+ejecutivo|resumen\s+(?:en\s+(?:1|un)\s+minuto|flash|rapido|del\s+dia)|como\s+esta\s+la\s+municipalidad\s+en\s+general|resumen\s+general\s+del\s+sistema)/.test(clean);

        if (pideResumenFlash) {
            const cardData = {
                titulo: 'Resumen Ejecutivo Flash — Gestión Municipal 2026',
                badgeType: 'success',
                badgeLabel: '⚡ Resumen Ejecutivo Flash (1 Minuto)',
                stats: [
                    { label: 'Padrón Activo', val: '1,727 Empleados', color: 'var(--accent-blue)' },
                    { label: 'Devengado 2026', val: 'S/. 33.69M (71.4%)', color: '#10b981' },
                    { label: 'Saldo en Caja', val: 'S/. 13.51M', color: '#f59e0b' }
                ],
                points: [
                    'Personal: 1,727 colaboradores y locadores distribuidos en 6 sedes operativas y 25 gerencias.',
                    'Órdenes: 2,589 órdenes emitidas en 2026 (189 de compra y 2,400 de servicio) y 38,021 históricas.',
                    'Finanzas: 71.4% de ejecución presupuestaria. Alerta prioritaria: revertir brecha de 1.84M en obras públicas.'
                ],
                actions: [
                    { label: 'Mando Central', icon: 'fa-solid fa-gauge-high', target: 'view-dashboard' },
                    { label: 'Presupuesto & Gastos', icon: 'fa-solid fa-receipt', target: 'view-finanzas' }
                ]
            };
            return {
                handled: true,
                reply: 'Resumen ejecutivo 2026: Contamos con 1,727 colaboradores activos, un PIM de 47.2 millones de soles con 71.4% de avance y 13.5 millones de saldo en caja. Alerta principal: acelerar la certificación de 1.84 millones en obras para evitar reversión.',
                card: cardData,
                action: { type: 'navigate', target: 'view-dashboard' }
            };
        }

        // 0. -0.5 CONSULTAS NUMÉRICAS Y ESTADÍSTICAS DE PRESUPUESTO & GASTOS (Cualquier variación en lenguaje natural)
        const esComandoFinanzas = (
            /(?:presupuesto|finanza|finanzas|gasto|gastos|gastad|gastar|saldo|caja|egreso|egresos|plata|dinero|fondos|recursos|pim|devengado|ejecutad|balance)/.test(clean) &&
            !/(?:quien\s+trabaja|quienes\s+trabajan|quien\s+labora|quienes\s+laboran|personal\s+de|trabajadores\s+de|oficina\s+de\s+planeamiento|oficina\s+de\s+administracion)/.test(clean)
        );

        if (esComandoFinanzas) {
            // Saldo disponible / Cuánto dinero nos queda / Saldo en caja
            if (/saldo|disponible|cuanto\s+(?:nos\s+)?queda|cuanta\s+plata\s+queda|cuanto\s+dinero\s+queda|balance\s+en\s+caja|cuanto\s+tengo\s+en\s+caja|plata\s+en\s+caja/.test(clean)) {
                return {
                    handled: true,
                    reply: 'El saldo disponible en caja municipal es de 13 millones 509 mil 175 soles, correspondiente al 28.6% del presupuesto anual restante.',
                    action: { type: 'navigate', target: 'view-finanzas' }
                };
            }

            // Presupuesto ejecutado / Gasto acumulado / Devengado
            if (/devengad|ejecutad|cuanto\s+se\s+ha\s+gastado|cuanto\s+va\s+gastado|cuanto\s+gastamos|cuanto\s+gaste|gasto\s+acumulado|cuanto\s+dinero\s+se\s+gasto|total\s+gastado/.test(clean)) {
                return {
                    handled: true,
                    reply: 'El presupuesto ejecutado asciende a 33 millones 690 mil 824 soles con 80 céntimos en 2026, lo que representa el 71.4% de la meta anual con 2,589 órdenes emitidas.',
                    action: { type: 'navigate', target: 'view-finanzas' }
                };
            }

            // Presupuesto Anual / PIM / Presupuesto Total
            if (/pim|presupuesto\s+anual|presupuesto\s+total|cuanto\s+es\s+el\s+presupuesto|mi\s+presupuesto|presupuesto\s+2026|cuanto\s+dinero\s+tenemos/.test(clean)) {
                return {
                    handled: true,
                    reply: 'El Presupuesto Institucional Modificado (PIM) 2026 de la Municipalidad es de 47 millones 200 mil soles, con un total histórico fiscalizado de más de 207 millones de soles.',
                    action: { type: 'navigate', target: 'view-finanzas' }
                };
            }

            // Navegación general a Presupuesto & Gastos
            return {
                handled: true,
                reply: 'Abriendo el módulo de Presupuesto & Gastos. PIM 2026: 47.2 millones de soles, devengado: 33.69 millones y saldo disponible en caja de 13.51 millones.',
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        // 0.0 MOSTRAR MÁS DE UN ÁREA / MULTI-ÁREA (0ms de latencia, sin lag)
        const multiAreasReq = extraerAreasSolicitadas(prompt, ctx);
        if (multiAreasReq && multiAreasReq.areas.length >= 2) {
            const nombres = multiAreasReq.areas.join(' y ');
            const reply = `Mostrando ${multiAreasReq.areas.length} áreas: ${nombres}, con ${multiAreasReq.total} colaboradores.`;
            return {
                handled: true,
                reply,
                action: { type: 'filter_areas', targets: multiAreasReq.areas }
            };
        }

        // 0. MOSTRAR TODOS LOS QUE TRABAJAN / QUITAR FILTROS (0ms)
        if (esComandoMostrarTodos(clean)) {
            return {
                handled: true,
                reply: `Mostrando a todos los ${ctx.totalPersonal} colaboradores en el directorio municipal.`,
                action: { type: 'show_all_personal' }
            };
        }

        // 0.1 EXPLICACIÓN DE DIAGRAMAS / QUÉ VES EN ESE DIAGRAMA (0ms)
        const esConsultaDiagrama = (
            /(?:que\s+ves\s+en\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|cuadro|mapa))/.test(clean) ||
            /(?:explicame\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|mapa))/.test(clean) ||
            /(?:que\s+(?:muestra|dice|hay\s+en)\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|mapa))/.test(clean) ||
            /(?:que\s+ves\s+ahi)|(?:que\s+ves\s+aca)|(?:que\s+ves\s+en\s+pantalla)/.test(clean) ||
            /(?:diagrama|grafico|grafica)\s+de\s+(?:areas?|sedes?|cargos?|matriz|densidad|capacidad)/.test(clean) ||
            /(?:que\s+significa\s+(?:este|ese)\s+(?:diagrama|grafico))/.test(clean)
        );
        if (esConsultaDiagrama) {
            return explicarDiagrama(prompt, ctx);
        }

        // 0.2 GUÍA INTERACTIVA DEL SISTEMA (¿CÓMO USO...?, ¿PARA QUÉ SIRVE...?, ¿DÓNDE PUEDO VER...?) (0ms)
        const guia = responderGuiaSistema(prompt, ctx);
        if (guia.handled) {
            return guia;
        }

        // 0.3 Búsqueda y consultas detalladas de colaboradores (0ms)
        const colaborador = buscarColaboradorInteligente(prompt, ctx);
        if (colaborador.handled) {
            return colaborador;
        }

        // 1. Control del Panel Izquierdo / Barra Lateral (0ms)
        if (/panel izquierdo|abrir panel|abre el panel|abre panel|despliega el panel|desplegar panel|despliega panel|cierra el panel|cerrar panel|cierra panel|ocultar panel|oculta el panel|sidebar|menu lateral|barra lateral/.test(clean)) {
            const isAbre = /abrir|abre|desplieg|mostrar/.test(clean);
            const isCierra = /cerrar|cierra|ocult/.test(clean);
            const target = isAbre ? 'open' : (isCierra ? 'close' : 'toggle');
            const reply = isAbre ? 'Listo, abriendo el panel izquierdo.' : (isCierra ? 'Listo, cerrando el panel izquierdo.' : 'Listo, alternando el panel izquierdo.');
            return { handled: true, reply, action: { type: 'toggle_sidebar', target } };
        }

        // 2. Lectura general de la pantalla ("léeme", "qué hay en pantalla", "léeme lo que hay", "léeme la pantalla")
        if (/leeme|leer pantalla|que hay en pantalla|dime que hay|que hay aca|leeme lo que hay|leeme la pantalla|leeme el resumen|leeme el dashboard/.test(clean)) {
            const textoLectura = leerPantallaEnVivo(ctx);
            return { handled: true, reply: textoLectura, action: { type: 'none' } };
        }

        // 7. Notificaciones operativas
        if (/notificacion|notificaciones|aviso|avisos|alerta|alertas|campana/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo el panel de notificaciones operativas.',
                action: { type: 'open_notifications', target: 'toggle' }
            };
        }

        // 8. Nuevo personal / Nuevo colaborador
        if (/nuevo personal|nuevo colaborador|agregar personal|alta de personal|registrar trabajador|anadir colaborador/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo formulario para registrar un nuevo colaborador.',
                action: { type: 'new_personal', target: 'open' }
            };
        }

        // 9. Sincronización de padrón
        if (/actualizar padron|sincronizar|sincroniza|recargar datos|actualizar datos/.test(clean)) {
            return {
                handled: true,
                reply: 'Sincronizando el padrón municipal en tiempo real.',
                action: { type: 'refresh' }
            };
        }

        // 10. Modos de color / Tema
        if (/modo oscuro|tema oscuro|pantalla oscura/.test(clean)) {
            return {
                handled: true,
                reply: 'Modo oscuro activado.',
                action: { type: 'theme', target: 'dark' }
            };
        }
        if (/modo claro|tema claro|pantalla clara/.test(clean)) {
            return {
                handled: true,
                reply: 'Modo claro activado.',
                action: { type: 'theme', target: 'light' }
            };
        }
        if (/cambiar tema|cambia el tema|cambiar color/.test(clean)) {
            return {
                handled: true,
                reply: 'Alternando el tema visual de la interfaz.',
                action: { type: 'theme', target: 'toggle' }
            };
        }

        // 11. Editor de paneles / Builder
        if (/editor|builder|editar dashboard|editar paneles|crear dashboard/.test(clean)) {
            return {
                handled: true,
                reply: 'Accediendo al editor de paneles y diagramas.',
                action: { type: 'navigate_builder', target: 'builder.html' }
            };
        }

        // 12. Navegación a Mapa / Sedes
        if (/mapa|ubicaci|satelit|geospacial|sedes en el mapa|centro geoespacial|sedes municipales/.test(clean)) {
            return {
                handled: true,
                reply: 'Desplegando el Centro Geoespacial y mapa de sedes municipales sin desplazamiento.',
                action: { type: 'navigate', target: 'view-ubicaciones' }
            };
        }

        // 13. Navegación a Analíticas / Dotación
        if (/analitica|analiticas|grafic|dotacion|estadistica|diagrama|treemap/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo analíticas de dotación y gráficos estadísticos.',
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        // 14. Navegación a Directorio de Personal & Locadores
        if (/locador|locadores|personal|directorio|colaborador|colaboradores|nomina|lista de trabajadores|quien trabaja/.test(clean)) {
            return {
                handled: true,
                reply: 'Mostrando el Directorio Integral de Personal y Locadores municipales.',
                action: { type: 'navigate', target: 'view-siga-locadores' }
            };
        }

        // 15. Navegación a Logística & Adquisiciones (OC/OS)
        if (/logistica|adquisicion|adquisiciones|ordenes de compra|ordenes de servicio|compras|ordenes|adjudicacion/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo el módulo de Logística y Órdenes de Compra y Servicio.',
                action: { type: 'navigate', target: 'view-siga-logistica' }
            };
        }

        // 16. Navegación a Padrón Maestro de Proveedores
        if (/proveedor|proveedores|padron de proveedores|contratista|contratistas|empresas proveedoras/.test(clean)) {
            return {
                handled: true,
                reply: 'Accediendo al Padrón Maestro de Proveedores y Contratistas.',
                action: { type: 'navigate', target: 'view-siga-proveedores' }
            };
        }

        // 17. Navegación a Margesí de Bienes & Patrimonio
        if (/patrimonio|activo|activos|bienes|margesi|inventario de bienes/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo el Margesí de Bienes y Patrimonio Institucional.',
                action: { type: 'navigate', target: 'view-siga-patrimonio' }
            };
        }

        // 18. Navegación a Cuadro Multianual de Necesidades
        if (/cuadro de necesidades|cmn|necesidades multianuales|requerimiento|requerimientos|programacion de compras/.test(clean)) {
            return {
                handled: true,
                reply: 'Desplegando el Cuadro Multianual de Necesidades programadas.',
                action: { type: 'navigate', target: 'view-siga-presupuesto' }
            };
        }

        // 19. Navegación a Presupuesto & Gastos
        if (/finanza|finanzas|presupuesto|gasto|gastos|ejecucion presupuestal|balance|caja/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo el panel de Control Presupuestal y Ejecución del Gasto.',
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        // 20. Navegación a Trazabilidad SIAF
        if (/siaf|fases siaf|compromiso|devengado|trazabilidad siaf|fases de ejecucion/.test(clean)) {
            return {
                handled: true,
                reply: 'Mostrando la Trazabilidad y Fases de Ejecución Presupuestaria del Gasto.',
                action: { type: 'navigate', target: 'view-siga-siaf' }
            };
        }

        // 21. Navegación a Mando General / Inicio
        if (/mando general|inicio|dashboard principal|resumen general|volver al inicio/.test(clean)) {
            return {
                handled: true,
                reply: 'Volviendo al Centro de Mando General.',
                action: { type: 'navigate', target: 'view-dashboard' }
            };
        }

        // 22. Historial y Auditoría
        if (/historial|auditoria|bitacora|actividad reciente|quien modifico/.test(clean)) {
            return {
                handled: true,
                reply: 'Abriendo el historial y auditoría de operaciones.',
                action: { type: 'navigate', target: 'view-historial' }
            };
        }

        // 23. Cerrar ventanas o modales
        if (/cerrar ventana|cierra la ventana|cerrar modal|cierra el modal/.test(clean)) {
            return {
                handled: true,
                reply: 'Cerrando ventana emergente.',
                action: { type: 'close_modal' }
            };
        }

        // 24. Consultas Específicas de Personal Clave y Funcionarios
        if (/keith|zuniga|capellan/.test(clean)) {
            return {
                handled: true,
                reply: 'Keith Marvin Zúñiga Capellán labora como Coordinador de Juventudes y Deportes en la Casa de la Cultura, con un promedio mensual de 42,606 soles con 75 céntimos y 8 pagos registrados.',
                action: { type: 'search_name', target: 'ZUÑIGA' }
            };
        }

        if (/ricardo|rodriguez malaver/.test(clean)) {
            return {
                handled: true,
                reply: 'Ricardo Alonso Rodríguez Malaver es el Administrador de la Unidad de Tecnología de la Información con DNI 12345678 y RUC 10123456789.',
                action: { type: 'search_name', target: 'RODRIGUEZ MALAVER' }
            };
        }

        if (/eric silva|silva/.test(clean)) {
            return {
                handled: true,
                reply: 'Eric Silva figura en el padrón de funcionarios de la Gerencia de Administración con cargo de alta responsabilidad ejecutiva.',
                action: { type: 'search_name', target: 'SILVA' }
            };
        }

        // 25. Conteos directos del Sistema Municipal (0ms)
        if (/cuanto personal|cuantos trabajadores|cuantos colaboradores|total colaboradores|total personal|cuantos locadores|cuantos somos/.test(clean)) {
            return {
                handled: true,
                reply: 'Actualmente el sistema cuenta con 1,899 colaboradores y locadores registrados, distribuidos en las 5 sedes distritales.',
                action: { type: 'navigate', target: 'view-siga-locadores' }
            };
        }

        if (/cuantas ordenes|ordenes registradas|cuantas compras/.test(clean)) {
            return {
                handled: true,
                reply: 'Se registran 5,151 órdenes de compra y de servicio procesadas con fases de certificación, compromiso y devengado.',
                action: { type: 'navigate', target: 'view-siga-logistica' }
            };
        }

        if (/cuantos proveedores|padron de proveedores|empresas contratistas/.test(clean)) {
            return {
                handled: true,
                reply: 'El padrón maestro cuenta con 1,779 proveedores y contratistas vigentes con validación RUC ante la entidad.',
                action: { type: 'navigate', target: 'view-siga-proveedores' }
            };
        }

        if (/cuanto presupuesto|cuanto se ha gastado|presupuesto municipal|ejecucion financiera/.test(clean)) {
            return {
                handled: true,
                reply: 'El presupuesto institucional supera los 45 millones de soles, con un avance de ejecución financiera superior al 68%.',
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        if (/cuantas areas|que areas tengo|areas registradas|areas municipales/.test(clean)) {
            const countAreas = Object.keys(ctx.conteoAreas).length || 38;
            const topAreas = ctx.areasOrdenadas.slice(0, 3).join(', ') || 'Seguridad Ciudadana, Limpieza Pública, Administración';
            return {
                handled: true,
                reply: `Tienes registradas ${countAreas} áreas orgánicas en el municipio. Las principales son: ${topAreas}.`,
                action: { type: 'navigate', target: 'view-analiticas' }
            };
        }

        if (/cuantas sedes|sedes registradas|sedes operativas|cuales son las sedes/.test(clean)) {
            return {
                handled: true,
                reply: 'Contamos con 6 sedes operativas en el distrito: Palacio Municipal, Casa de la Cultura, Sede Villa Señor de los Milagros, Base CECOM / Seguridad Ciudadana, Base de Fiscalización y Control, y Maestranza y Servicios Públicos.',
                action: { type: 'navigate', target: 'view-ubicaciones' }
            };
        }

        if (/sede con mas|mayor concentracion|sede principal/.test(clean)) {
            return {
                handled: true,
                reply: `La sede con mayor despliegue de personal es ${ctx.topSede || 'Palacio Municipal'}, con alta concentración operativa.`,
                action: { type: 'filter_sede', target: ctx.topSede }
            };
        }

        if (/area con mas|mayor dotacion|area principal/.test(clean)) {
            return {
                handled: true,
                reply: `El área con mayor personal es ${ctx.topArea || 'Seguridad Ciudadana'}, con fuerte presencia operativa en el distrito.`,
                action: { type: 'filter_area', target: ctx.topArea }
            };
        }

        // 26. Búsqueda por DNI
        const dniMatch = clean.match(/(?:dni|documento|buscar dni)\s*([0-9]{7,8})/);
        if (dniMatch) {
            return {
                handled: true,
                reply: `Buscando colaborador con DNI ${dniMatch[1]} en el padrón distrital.`,
                action: { type: 'search_dni', target: dniMatch[1] }
            };
        }

        return { handled: false };
    }

    /**
     * Motor de Inteligencia y Procesamiento de Voz
     */
    async function procesarComandoVoz(rawTranscript, isFinal) {
        if (isSpeaking) return;

        const texto = normalizarAudio(rawTranscript);
        if (!texto || texto.length <= 1) return;

        const ahora = Date.now();

        // Evitar eco de la última respuesta hablada
        if (lastSpokenText && (ahora - speakingEndedAt) < 2500 && texto.length > 8 && lastSpokenText.includes(texto)) {
            return;
        }

        // Mostrar transcripción en tiempo real en el HUD
        actualizarHUD('listening', `Escuchando: "${rawTranscript}"`, 'fa-solid fa-microphone-lines');

        // Procesar la orden solo cuando la frase esté completada
        if (!isFinal) return;

        // Detección de invocación con "C3", "Comando C3", "Oye C3", "Jarvis"
        const esInvocacionC3 = /\b(c3|ce tres|se tres|comando c3|oye c3|hola c3|asistente c3|asistente|jarvis)\b/i.test(texto);

        let ordenLimpia = texto
            .replace(/\b(c3|ce tres|se tres|comando c3|oye c3|hola c3|asistente c3|asistente|jarvis)\b/gi, '')
            .replace(/^(?:por\s+favor|oye|quiero\s+que|hazme|puedes|necesito\s+que)\s+/i, '')
            .trim();

        // 1. Si solo se dijo la palabra de activación ("C3", "Comando C3", etc.)
        if (esInvocacionC3 && (!ordenLimpia || ordenLimpia.length <= 1)) {
            wakeWordActiveTime = ahora;
            if (ahora - lastCommandTime < 1800) return;
            lastCommandTime = ahora;
            actualizarHUD('listening', 'Comando C3 en línea. Te escucho...', 'fa-solid fa-microphone');
            responderPorVoz('A tus órdenes. Comando C3 en escucha. ¿Qué orden o consulta deseas ejecutar?');
            return;
        }

        // 2. Si dijo "C3 analiza lo que digo" o similar
        if (/^(?:analiza(?:\s+lo\s+que\s+(?:digo|te\s+digo))?|escucha|atento)$/.test(ordenLimpia)) {
            actualizarHUD('listening', 'Comando C3: analizando tu orden...', 'fa-solid fa-headset');
            responderPorVoz('Comando C3 listo y analizando. Dime la orden o consulta que deseas ejecutar sobre el sistema.');
            return;
        }

        const consultaUsuario = rawTranscript.trim();
        if (ahora - lastCommandTime < 1200 && lastHandledPhrase === consultaUsuario) return;
        lastCommandTime = ahora;
        lastHandledPhrase = consultaUsuario;

        // Si se invocó con C3, mostrar indicador de análisis en el HUD
        if (esInvocacionC3 && ordenLimpia) {
            actualizarHUD('thinking', `Comando C3 analizando: "${ordenLimpia}"...`, 'fa-solid fa-bolt-lightning');
        }

        const ctx = obtenerContextoDashboard();

        // =========================================================================
        // TIER 1: EJECUCIÓN INSTANTÁNEA (0ms de espera)
        // Todos los botones, vistas, panel lateral, lecturas y datos de pantalla
        // =========================================================================
        const queryAEvaluar = (ordenLimpia && ordenLimpia.length > 2) ? ordenLimpia : consultaUsuario;
        let instantaneo = evaluarComandoInstantaneo(queryAEvaluar, ctx);
        if (!instantaneo.handled && queryAEvaluar !== consultaUsuario) {
            instantaneo = evaluarComandoInstantaneo(consultaUsuario, ctx);
        }

        if (instantaneo.handled) {
            actualizarHUD('speaking', instantaneo.reply, 'fa-solid fa-bolt-lightning');
            if (instantaneo.card) {
                mostrarTarjetaRecomendacion(
                    instantaneo.card.titulo,
                    instantaneo.card.badgeType,
                    instantaneo.card.badgeLabel,
                    instantaneo.card.stats,
                    instantaneo.card.points,
                    instantaneo.card.actions
                );
            } else if (isCopilotOpen) {
                agregarMensajeChat('assistant', instantaneo.reply);
            }
            if (instantaneo.action) {
                ejecutarAccionUI(instantaneo.action);
            }
            responderPorVoz(instantaneo.reply);
            return;
        }

        // =========================================================================
        // TIER 2: CONSULTA CON OPENJARVIS C3 EN BACKEND
        // Solo para preguntas abiertas, análisis complejos y recomendaciones
        // =========================================================================
        isQueryingAi = true;
        actualizarHUD('thinking', `OpenJarvis C3 analizando: "${queryAEvaluar}"...`, 'fa-solid fa-microchip');

        try {
            // Petición al backend con IA (la API Key está oculta en backend/.env)
            const response = await fetch('/api/ai/voice', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: queryAEvaluar,
                    context: {
                        totalPersonal: ctx.totalPersonal,
                        conteoSedes: ctx.conteoSedes,
                        sedesOrdenadas: ctx.sedesOrdenadas,
                        topSede: ctx.topSede,
                        topSedeCount: ctx.topSedeCount,
                        topSedes3: ctx.topSedes3,
                        conteoAreas: ctx.conteoAreas,
                        areasOrdenadas: ctx.areasOrdenadas,
                        topArea: ctx.topArea,
                        topAreaCount: ctx.topAreaCount,
                        topAreas3: ctx.topAreas3,
                        conteoCargos: ctx.conteoCargos,
                        cargosOrdenados: ctx.cargosOrdenados,
                        topCargo: ctx.topCargo,
                        topCargoCount: ctx.topCargoCount,
                        topCargos3: ctx.topCargos3,
                        vistaActiva: ctx.vistaActiva,
                        activeSectionId: ctx.activeSectionId
                    }
                })
            });

            isQueryingAi = false;

            if (!response.ok) {
                throw new Error(`Servidor HTTP ${response.status}`);
            }

            const data = await response.json();
            const reply = data.reply || 'He recibido tu orden.';

            if (data.card) {
                mostrarTarjetaRecomendacion(
                    data.card.titulo,
                    data.card.badgeType,
                    data.card.badgeLabel,
                    data.card.stats,
                    data.card.points,
                    data.card.actions
                );
            } else if (isCopilotOpen) {
                agregarMensajeChat('assistant', reply);
            }

            // Ejecutar acción en la interfaz si la IA sugirió alguna
            if (data.action) {
                ejecutarAccionUI(data.action);
            }

            // Hablar la respuesta en voz alta
            responderPorVoz(reply);

        } catch (error) {
            isQueryingAi = false;
            console.warn('[C3 Voice] Error en API de IA, ejecutando resolución local:', error);
            
            // Resolución local de emergencia
            const fallback = resolverLocalmente(consultaUsuario, ctx);
            if (fallback.card) {
                mostrarTarjetaRecomendacion(
                    fallback.card.titulo,
                    fallback.card.badgeType,
                    fallback.card.badgeLabel,
                    fallback.card.stats,
                    fallback.card.points,
                    fallback.card.actions
                );
            } else if (isCopilotOpen) {
                agregarMensajeChat('assistant', fallback.reply);
            }
            if (fallback.action) ejecutarAccionUI(fallback.action);
            responderPorVoz(fallback.reply);
        }
    }

    /**
     * Resolutor semántico local para contingencias
     */
    function resolverLocalmente(prompt, ctx) {
        const instantaneo = evaluarComandoInstantaneo(prompt, ctx);
        if (instantaneo.handled) {
            return instantaneo;
        }

        const clean = normalizarAudio(prompt);

        if (/recomien|sugiere|sugerencia|consejo|que\s+opinas|que\s+sugieres|asesor/.test(clean)) {
            const cardData = {
                titulo: 'Recomendación Estratégica Integral C3',
                badgeType: 'advisor',
                badgeLabel: '💡 Asesoría Municipal IA',
                stats: [
                    { label: 'PIM 2026', val: 'S/. 47.20M', color: 'var(--accent-blue)' },
                    { label: 'Devengado', val: 'S/. 33.69M (71.4%)', color: '#10b981' },
                    { label: 'En Riesgo', val: 'S/. 1.84M', color: '#ef4444' }
                ],
                points: [
                    'Acelerar la ejecución en Obras Públicas (54%) para revertir el atraso respecto a la meta calendario.',
                    'Monitorear la concentración de gasto en los 2 proveedores principales para diversificar compras.',
                    `Supervisar la dotación en ${ctx.topArea}, que concentra el mayor personal con ${ctx.topAreaCount} colaboradores.`
                ],
                actions: [
                    { label: 'Ver Módulo Presupuesto', icon: 'fa-solid fa-receipt', target: 'view-finanzas' },
                    { label: 'Ver Mando Central', icon: 'fa-solid fa-gauge-high', target: 'view-dashboard' }
                ]
            };
            return {
                reply: `Te recomiendo supervisar prioritariamente la partida de obras públicas con 54% de ejecución para evitar revertir 1.84 millones al estado, y vigilar la dotación en ${ctx.topArea} con ${ctx.topAreaCount} trabajadores.`,
                card: cardData,
                action: { type: 'navigate', target: 'view-finanzas' }
            };
        }

        return {
            reply: `He procesado tu consulta. En el sistema municipal contamos con ${ctx.totalPersonal} colaboradores registrados, 2,589 órdenes emitidas en 2026 y un presupuesto anual PIM de 47.2 millones de soles.`,
            action: { type: 'none' }
        };
    }

    /**
     * Inicialización del Reconocedor de Voz
     */
    function asegurarReconocedor() {
        if (!hasSpeechRec) return null;
        if (recognition) return recognition;

        try {
            recognition = new SpeechRecognition();
            recognition.lang = 'es-PE';
            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onstart = () => {
                isListeningActive = true;
                actualizarBotonCabecera(true);
                actualizarEstadoUI();
            };

            recognition.onresult = (event) => {
                if (isSpeaking) return;

                let interimStr = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    const transcript = event.results[i][0].transcript.trim();
                    const isFinal = event.results[i].isFinal;

                    if (isFinal && transcript) {
                        agregarMensajeChat('user', transcript);
                        procesarComandoVoz(transcript, true);
                    } else if (transcript) {
                        interimStr = transcript;
                    }
                }
                if (interimStr) {
                    actualizarTextoEscuchando(interimStr);
                }
            };

            recognition.onerror = (e) => {
                console.debug('[C3 Voice Evento]', e.error);
                if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
                    isListeningActive = false;
                    actualizarBotonCabecera(false);
                    actualizarEstadoUI('Permiso de micrófono no otorgado. Escribe tu consulta abajo.');
                } else if (e.error === 'audio-capture') {
                    isListeningActive = false;
                    actualizarBotonCabecera(false);
                    actualizarEstadoUI('No se detectó micrófono. Escribe tu consulta abajo.');
                } else if (e.error === 'network') {
                    actualizarEstadoUI('El reconocimiento por voz requiere conexión a internet.');
                }
            };

            recognition.onend = () => {
                isListeningActive = false;
                actualizarBotonCabecera(false);
                actualizarEstadoUI();
                if (!isSpeaking && userEnabled && isCopilotOpen) {
                    setTimeout(() => {
                        if (!isSpeaking && userEnabled && isCopilotOpen) {
                            iniciarMicrofono();
                        }
                    }, 400);
                }
            };

            return recognition;
        } catch (err) {
            console.warn('[C3 Voice] Error asegurando reconocedor:', err);
            return null;
        }
    }

    function iniciarMicrofono() {
        if (isSpeaking) return;
        if (!hasSpeechRec) {
            actualizarEstadoUI();
            return;
        }
        userEnabled = true;
        const rec = asegurarReconocedor();
        if (!rec) return;

        try {
            rec.start();
        } catch (e) {
            if (e.name === 'InvalidStateError') {
                isListeningActive = true;
                actualizarBotonCabecera(true);
                actualizarEstadoUI();
            }
        }
    }

    function detenerMicrofono() {
        userEnabled = false;
        isListeningActive = false;
        actualizarBotonCabecera(false);
        if (recognition) {
            try {
                recognition.abort();
            } catch (e) {}
        }
        actualizarEstadoUI();
    }

    function alternarMicrofono() {
        if (isListeningActive) {
            detenerMicrofono();
            actualizarHUD('action', 'Micrófono en pausa', 'fa-solid fa-microphone-slash');
        } else {
            userEnabled = true;
            iniciarMicrofono();
            actualizarHUD('listening', 'Micrófono activado. Te escucho...', 'fa-solid fa-microphone');
        }
    }

    function abrirCopiloto() {
        const modal = document.getElementById('c3-copilot-modal');
        if (!modal) return;

        modal.style.display = 'flex';
        modal.offsetHeight; // forzar reflow
        modal.classList.add('active');
        isCopilotOpen = true;

        const input = document.getElementById('copilot-text-input');
        if (input) setTimeout(() => input.focus(), 150);

        if (hasSpeechRec) {
            userEnabled = true;
            iniciarMicrofono();
        } else {
            actualizarEstadoUI('Modo texto activo (Reconocimiento por voz no disponible en este navegador)');
        }
    }

    function cerrarCopiloto() {
        const modal = document.getElementById('c3-copilot-modal');
        if (modal) {
            modal.classList.remove('active');
            setTimeout(() => {
                modal.style.display = 'none';
            }, 250);
        }
        isCopilotOpen = false;
        detenerMicrofono();
        if (synth) {
            try { synth.cancel(); } catch (e) {}
        }
    }

    function alternarCopiloto() {
        if (isCopilotOpen) {
            cerrarCopiloto();
        } else {
            abrirCopiloto();
        }
    }

    /**
     * Vinculación de controles en el DOM
     */
    function vincularControles() {
        const toggleBtn = document.getElementById('voice-assistant-toggle-btn');
        if (toggleBtn) {
            toggleBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                alternarCopiloto();
            };
        }

        const closeBtn = document.getElementById('copilot-close-btn');
        if (closeBtn) {
            closeBtn.onclick = (e) => {
                e.preventDefault();
                cerrarCopiloto();
            };
        }

        const modalOverlay = document.getElementById('c3-copilot-modal');
        if (modalOverlay) {
            modalOverlay.onclick = (e) => {
                if (e.target === modalOverlay) {
                    cerrarCopiloto();
                }
            };
        }

        const micBtn = document.getElementById('copilot-mic-toggle-btn');
        if (micBtn) {
            micBtn.onclick = (e) => {
                e.preventDefault();
                alternarMicrofono();
            };
        }

        const inputForm = document.getElementById('copilot-input-form');
        const textInput = document.getElementById('copilot-text-input');
        if (inputForm && textInput) {
            inputForm.onsubmit = (e) => {
                e.preventDefault();
                const q = textInput.value.trim();
                if (!q) return;
                textInput.value = '';
                agregarMensajeChat('user', q);
                procesarComandoVoz(q, true);
            };
        }

        document.querySelectorAll('.copilot-chip').forEach(chip => {
            chip.onclick = (e) => {
                e.preventDefault();
                const cmd = chip.getAttribute('data-cmd') || chip.textContent.trim();
                if (cmd) {
                    agregarMensajeChat('user', chip.textContent.trim());
                    procesarComandoVoz(cmd, true);
                }
            };
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isCopilotOpen) {
                cerrarCopiloto();
            }
        });
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        vincularControles();
    } else {
        document.addEventListener('DOMContentLoaded', vincularControles);
    }

    // Exponer API global
    window.VoiceAssistant = {
        open: () => abrirCopiloto(),
        close: () => cerrarCopiloto(),
        toggle: () => alternarCopiloto(),
        start: () => iniciarMicrofono(),
        stop: () => detenerMicrofono(),
        speak: (msg) => responderPorVoz(msg),
        query: (cmd) => {
            agregarMensajeChat('user', cmd);
            return procesarComandoVoz(cmd, true);
        },
        getContext: () => obtenerContextoDashboard()
    };
})();
