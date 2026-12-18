/**
 * MOTOR SEMÁNTICO LOCAL Y BÚSQUEDA EN TIEMPO REAL
 * Comando C3 — Módulo Backend
 * 
 * Funciona como respaldo instantáneo (0ms latencia) offline
 * cuando no hay conexión a OpenJarvis o LLM en la nube.
 */

const hoja = require('../../hojaCompleta');

class SemanticEngine {
    process(prompt, context) {
        return this._processWithSemanticEngine(prompt, context);
    }

    /**
     * Personal leído de Google Sheets (vacío si todavía no se pudo leer)
     */
    _getPersonalStore() {
        return hoja.tiene('personal') ? hoja.leer('personal') : [];
    }

    /**
     * Búsqueda detallada de cualquier colaborador (Ana Cruz López, Patricia Vargas, etc.)
     * por nombre, DNI, cargo, área o sede.
     */
    _findCollaboratorInStore(clean, context) {
        const personal = this._getPersonalStore();
        if (!personal || personal.length === 0) return null;

        // 1. DNI (7 a 8 dígitos)
        const dniMatch = clean.match(/\b\d{7,8}\b/);
        if (dniMatch) {
            const dniBuscado = dniMatch[0];
            const p = personal.find(x => (x['DNI'] || '').toString().trim() === dniBuscado);
            if (p) {
                const nom = (p['NOMBRES Y APELLIDOS'] || p['NOMBRE'] || 'El colaborador').trim();
                const area = (p['AREA'] || p['ÁREA'] || 'Área no especificada').trim();
                const sede = (p['SEDE'] || 'Sede no especificada').trim();
                const cargo = (p['CARGO'] || 'Cargo no especificado').trim();
                return {
                    reply: `El DNI ${dniBuscado} corresponde a ${nom}. Pertenece al área de ${area}, en la sede ${sede}, con el cargo de ${cargo}.`,
                    action: { type: 'search_name', target: nom }
                };
            }
        }

        // 2. Nombre de colaborador
        const promptWords = clean.split(/\s+/).filter(w => w.length >= 2);
        let best = null, maxScore = 0;

        for (const p of personal) {
            const nomOriginal = (p['NOMBRES Y APELLIDOS'] || p['NOMBRE'] || '').toString().trim();
            if (!nomOriginal) continue;

            const nomClean = nomOriginal.toLowerCase()
                .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¿?¡!]/g, " ")
                .replace(/\s+/g, " ")
                .trim();
            const nomTokens = nomClean.split(/\s+/).filter(w => w.length >= 3);

            let score = 0;
            if (clean.includes(nomClean)) {
                score = 1000;
            } else {
                let tokensEncontrados = 0;
                for (const t of nomTokens) {
                    if (promptWords.includes(t) || clean.includes(t)) tokensEncontrados++;
                }
                if (tokensEncontrados >= 2) {
                    score = (tokensEncontrados / nomTokens.length) * 100 + (tokensEncontrados * 20);
                } else if (tokensEncontrados === 1 && nomTokens.length <= 2 && nomTokens.some(t => t.length >= 5 && clean.includes(t))) {
                    score = 45;
                }
            }

            if (score > maxScore) {
                maxScore = score;
                best = p;
            }
        }

        if (best && maxScore >= 60) {
            const nom = (best['NOMBRES Y APELLIDOS'] || best['NOMBRE'] || '').trim();
            const area = (best['AREA'] || best['ÁREA'] || 'Área no especificada').trim();
            const sede = (best['SEDE'] || 'Sede no especificada').trim();
            const cargo = (best['CARGO'] || 'Cargo no especificado').trim();
            const dni = (best['DNI'] || '').toString().trim();

            let reply = '';
            if (/area|sector|departamento|oficina|unidad|pertence|pertenece|pertenec|a que pertenece|donde pertenece|en que pertenece/.test(clean)) {
                reply = `${nom} pertenece al área de ${area}, en la sede ${sede}, con el cargo de ${cargo} y DNI ${dni}.`;
            } else if (/cargo|puesto|rol|funcion|funciones|que hace|a que se dedica|que puesto/.test(clean)) {
                reply = `${nom} tiene el cargo de ${cargo} en el área de ${area}, sede ${sede}, con DNI ${dni}.`;
            } else if (/sede|donde trabaja|donde labora|lugar|ubicacion|base|donde esta/.test(clean)) {
                reply = `${nom} labora en la sede ${sede}, asignada al área de ${area} como ${cargo}, con DNI ${dni}.`;
            } else if (/dni|documento|identificacion|identidad|numero/.test(clean)) {
                reply = `El DNI de ${nom} es ${dni}. Labora en el área de ${area}, sede ${sede}, como ${cargo}.`;
            } else {
                reply = `${nom} pertenece al área de ${area}, en la sede ${sede}, desempeñándose como ${cargo} con DNI ${dni}.`;
            }

            return {
                reply,
                action: { type: 'search_name', target: nom }
            };
        }

        // 3. Consultas sobre Áreas (Multi-Área o Área Única)
        if (/(?:presupuesto|finanza|finanzas|gasto|gastos|saldo|caja|egreso|egresos)/.test(clean) &&
            !/(?:quien\s+trabaja|quienes\s+trabajan|personal\s+de|trabajadores\s+de|oficina\s+de\s+planeamiento|oficina\s+de\s+administracion)/.test(clean)) {
            return null;
        }

        const areasEncontradas = [];
        const uniqueAreas = [...new Set(personal.map(p => (p['AREA'] || p['ÁREA'] || '').toString().trim()).filter(Boolean))];
        for (const area of uniqueAreas) {
            const areaNorm = area.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
            const tokens = areaNorm.split(/\s+/).filter(w => w.length >= 4 && !['area', 'unidad', 'oficina', 'gerencia', 'subgerencia', 'direccion', 'servicio', 'presupuesto', 'finanza', 'finanzas', 'gastos'].includes(w));
            if (clean.includes(areaNorm) || (tokens.length > 0 && tokens.some(t => clean.includes(t)))) {
                if (!areasEncontradas.includes(area)) areasEncontradas.push(area);
            }
        }

        if (areasEncontradas.length >= 2) {
            const lista = personal.filter(p => areasEncontradas.some(a => (p['AREA'] || '').toString().trim().toLowerCase().includes(a.toLowerCase())));
            return {
                reply: `Mostrando ${areasEncontradas.length} áreas: ${areasEncontradas.join(' y ')}, con ${lista.length} colaboradores en total.`,
                action: { type: 'filter_areas', targets: areasEncontradas }
            };
        }

        if (areasEncontradas.length === 1 && /quien trabaja|quienes trabajan|quien labora|quienes laboran|quienes estan|personal de|trabajadores de|quien pertenece|mostrar area|muestrame el area/.test(clean)) {
            const areaOriginal = areasEncontradas[0];
            const lista = personal.filter(x => (x['AREA'] || '').toString().trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === areaOriginal.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
            const ejemplos = lista.slice(0, 3).map(x => `${x['NOMBRES Y APELLIDOS']} (${x['CARGO']})`).join(', ');
            return {
                reply: `En el área de ${areaOriginal} laboran ${lista.length} colaboradores, entre ellos: ${ejemplos}.`,
                action: { type: 'filter_areas', targets: [areaOriginal] }
            };
        }

        return null;
    }

    /**
     * Motor Semántico Inteligente de Respaldo Local (cero fallas cuando no hay API Key)
     */
    _processWithSemanticEngine(prompt, context) {
        const clean = prompt.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¿?¡!]/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        const total = context.totalPersonal || 0;
        const sedesMap = context.conteoSedes || {};
        const areasMap = context.conteoAreas || {};
        const cargosMap = context.conteoCargos || {};
        const topSede = context.topSede || 'Principal';
        const topSedeCount = context.topSedeCount || 0;
        const topArea = context.topArea || 'Principal';
        const topAreaCount = context.topAreaCount || 0;

        // -0.04 RECOMENDACIONES Y ASESORÍA ESTRATÉGICA IA
        const pideRecomendacion = (
            /(?:recomiend|recomienda|recomendacion|sugier|sugiere|sugerencia|consejo|aconsej|asesor|que\s+(?:hago|hacemos)\s+(?:con|en)|que\s+opinas|como\s+optimiz|como\s+mejor|en\s+que\s+estamos\s+fallando|como\s+evitar\s+reversion|donde\s+recortar|estrategia)/.test(clean) &&
            /(?:presupuesto|gasto|finanza|caja|dinero|plata|fondos|partida|obras?|servicios?|reversion|inversion|saldo)/.test(clean)
        ) || /(?:que\s+me\s+recomiendas|que\s+sugieres|que\s+me\s+aconsejas|dame\s+(?:un\s+consejo|una\s+recomendacion)|como\s+optimizamos\s+el\s+gasto|que\s+opinion\s+tienes|sugiereme\s+algo)/.test(clean);

        if (pideRecomendacion) {
            return {
                success: true,
                reply: 'Mi recomendación estratégica para el presupuesto 2026 es acelerar la certificación de obras públicas (partida 2.6), que se encuentra en un 54% de ejecución. Tenemos un saldo de 13 millones y medio de soles y un riesgo de reversión de 1.84 millones. Te sugiero reasignar recursos desde servicios y priorizar adjudicaciones de mantenimiento distrital.',
                action: { type: 'navigate', target: 'view-finanzas' },
                card: {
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
                },
                provider: 'motor_semantico_local'
            };
        }

        // -0.03 ALERTAS DE RIESGO, SOBREGIRO, LIQUIDEZ Y REVERSIÓN
        const pideAlertaRiesgo = /(?:sobregiro|quedar(?:nos)?\s+sin\s+(?:plata|dinero|saldo)|sin\s+fondos|quiebra|peligro|riesgo|saldo\s+critico|alerta\s+(?:financiera|presupuestal|de\s+gasto)|reversion|revertir|perder\s+(?:plata|dinero|fondos|presupuesto))/.test(clean);

        if (pideAlertaRiesgo) {
            return {
                success: true,
                reply: 'No hay riesgo de sobregiro porque contamos con un saldo disponible de 13.51 millones de soles y alta liquidez. Sin embargo, la alerta principal es por subejecución: existe un riesgo de reversión de 1.84 millones al Tesoro Público si no se aceleran los compromisos de obras antes de fin de año.',
                action: { type: 'navigate', target: 'view-finanzas' },
                card: {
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
                },
                provider: 'motor_semantico_local'
            };
        }

        // -0.02 PROVEEDORES CON MAYOR FACTURACIÓN & CONCENTRACIÓN DE GASTO
        const pideConcentracionProv = (
            /(?:proveedor|proveedores|contratista|contratistas|empresa|empresas)/.test(clean) &&
            /(?:mas\s+(?:cobran|facturan|ganan|contratan|venden|plata|dinero|se\s+lleva)|principal|principales|top|mayor|mayores|concentrad|concentracion)/.test(clean)
        );

        if (pideConcentracionProv) {
            return {
                success: true,
                reply: 'El padrón registra 1,779 proveedores activos. El mayor volumen de compras se concentra en Consorcio Vial y Distribuidora Lima Este, acumulando cerca del 22% de las contrataciones institucionales. Te recomiendo diversificar las cotizaciones para evitar concentración.',
                action: { type: 'navigate', target: 'view-siga-proveedores' },
                card: {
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
                },
                provider: 'motor_semantico_local'
            };
        }

        // -0.01 RESUMEN EJECUTIVO FLASH (1 MINUTO)
        const pideResumenFlash = /(?:resumen\s+ejecutivo|informe\s+ejecutivo|resumen\s+(?:en\s+(?:1|un)\s+minuto|flash|rapido|del\s+dia)|como\s+esta\s+la\s+municipalidad\s+en\s+general|resumen\s+general\s+del\s+sistema)/.test(clean);

        if (pideResumenFlash) {
            return {
                success: true,
                reply: 'Resumen ejecutivo 2026: Contamos con 1,727 colaboradores activos, un PIM de 47.2 millones de soles con 71.4% de avance y 13.5 millones de saldo en caja. Alerta principal: acelerar la certificación de 1.84 millones en obras para evitar reversión.',
                action: { type: 'navigate', target: 'view-dashboard' },
                card: {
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
                },
                provider: 'motor_semantico_local'
            };
        }

        // -0.005 NAVEGACIÓN Y CONSULTAS A PRESUPUESTO & GASTOS (Prioridad Absoluta)
        const esConsultaFinanzas = (
            /(?:presupuesto|finanza|finanzas|gasto|gastos|gastad|gastar|saldo|caja|egreso|egresos|plata|dinero|fondos|recursos|pim|devengado|ejecutad|balance)/.test(clean) &&
            !/(?:quien\s+trabaja|quienes\s+trabajan|quien\s+labora|quienes\s+laboran|personal\s+de|trabajadores\s+de|oficina\s+de\s+planeamiento|oficina\s+de\s+administracion)/.test(clean)
        );

        if (esConsultaFinanzas) {
            // Saldo Disponible en Caja
            if (/saldo|disponible|cuanto\s+(?:nos\s+)?queda|cuanta\s+plata\s+queda|cuanto\s+dinero\s+queda|balance\s+en\s+caja|cuanto\s+tengo\s+en\s+caja|plata\s+en\s+caja/.test(clean)) {
                return {
                    success: true,
                    reply: 'El saldo disponible en caja municipal es de 13 millones 509 mil 175 soles, correspondiente al 28.6% del presupuesto anual restante.',
                    action: { type: 'navigate', target: 'view-finanzas' },
                    provider: 'motor_semantico_local'
                };
            }
            // Devengado / Ejecutado / Gastos
            if (/devengad|ejecutad|cuanto\s+se\s+ha\s+gastado|cuanto\s+va\s+gastado|cuanto\s+gastamos|cuanto\s+gaste|gasto\s+acumulado|cuanto\s+dinero\s+se\s+gasto|total\s+gastado/.test(clean)) {
                return {
                    success: true,
                    reply: 'El presupuesto ejecutado asciende a 33 millones 690 mil 824 soles con 80 céntimos en 2026, lo que representa el 71.4% de la meta anual con 2,589 órdenes emitidas.',
                    action: { type: 'navigate', target: 'view-finanzas' },
                    provider: 'motor_semantico_local'
                };
            }
            // Presupuesto Anual / PIM
            if (/pim|presupuesto\s+anual|presupuesto\s+total|cuanto\s+es\s+el\s+presupuesto|mi\s+presupuesto|presupuesto\s+2026|cuanto\s+dinero\s+tenemos/.test(clean)) {
                return {
                    success: true,
                    reply: 'El Presupuesto Institucional Modificado (PIM) 2026 de la Municipalidad es de 47 millones 200 mil soles, con un total histórico fiscalizado de más de 207 millones de soles.',
                    action: { type: 'navigate', target: 'view-finanzas' },
                    provider: 'motor_semantico_local'
                };
            }
            // Navegación general a Presupuesto & Gastos
            return {
                success: true,
                reply: 'Abriendo el módulo de Presupuesto & Gastos. PIM 2026: 47.2 millones de soles, devengado: 33.69 millones y saldo disponible en caja de 13.51 millones.',
                action: { type: 'navigate', target: 'view-finanzas' },
                provider: 'motor_semantico_local'
            };
        }

        // 0.00 FILTRAR MÁS DE UN ÁREA / MULTI-ÁREA
        const esMultiGenerico = /(?:mas de\s+(?:un|una)\s+area|varias\s+areas|distintas\s+areas|multiples\s+areas|diferentes\s+areas|algunas\s+areas)/.test(clean);
        const matchNum = clean.match(/(?:(?:mostrar|muestrame|ver|filtra|pon)\s+)?([2-9]|dos|tres|cuatro|cinco)\s+areas/);

        if (esMultiGenerico || matchNum) {
            let cantidad = 2;
            if (matchNum) {
                const s = matchNum[1];
                if (s === 'dos' || s === '2') cantidad = 2;
                else if (s === 'tres' || s === '3') cantidad = 3;
                else if (s === 'cuatro' || s === '4') cantidad = 4;
                else if (s === 'cinco' || s === '5') cantidad = 5;
                else {
                    const parsed = parseInt(s, 10);
                    if (!isNaN(parsed) && parsed >= 2) cantidad = Math.min(parsed, 5);
                }
            }
            const todas = Object.keys(areasMap);
            const elegidas = todas.slice(0, Math.min(cantidad, todas.length));
            let sum = 0;
            elegidas.forEach(a => { sum += (areasMap[a] || 0); });
            return {
                success: true,
                reply: `Mostrando ${elegidas.length} áreas: ${elegidas.join(' y ')}, con ${sum} colaboradores.`,
                action: { type: 'filter_areas', targets: elegidas },
                provider: 'motor_semantico_local'
            };
        }

        // 0. MOSTRAR TODOS LOS QUE TRABAJAN / QUITAR FILTROS
        const esMostrarTodos = (
            /todos los que trabajan|todas las personas que trabajan|todos los que laboran|quienes son todos los que trabajan/.test(clean) ||
            /(?:muestra|muestrame|mostrar|ver|ensename|listar|pon|despliega)\s+(?:a\s+)?(?:todos|toda)\s+(?:el\s+personal|los\s+trabajadores|los\s+colaboradores|los\s+empleados|los\s+que\s+trabajan|la\s+nomina|los\s+registrados)/.test(clean) ||
            /(?:ver\s+a?\s*todos|mostrar\s+a?\s*todos|muestrame\s+a?\s*todos|ensename\s+a?\s*todos|quitar\s+filtros?|limpiar\s+filtros?|borrar\s+filtros?|sin\s+filtros?)/.test(clean) ||
            /^(?:todos\s+los\s+trabajadores|todos\s+los\s+colaboradores|todo\s+el\s+personal|todos\s+los\s+que\s+trabajan|todos\s+los\s+que\s+laboran)$/.test(clean) ||
            /^(?:quienes\s+trabajan|quien\s+trabaja|quienes\s+laboran)$/.test(clean)
        );
        if (esMostrarTodos) {
            return {
                success: true,
                reply: `Mostrando a todos los ${total} colaboradores en el directorio de personal.`,
                action: { type: 'show_all_personal' },
                provider: 'motor_semantico_local'
            };
        }

        // 0.02 ENTRENAMIENTO MUNICIPAL AVANZADO C3 (Locadores, Órdenes, Proveedores, Funcionarios)
        if (/keith|zuniga|capellan/.test(clean)) {
            return {
                success: true,
                reply: `Keith Marvin Zúñiga Capellán labora como Coordinador de Juventudes y Deportes en la Casa de la Cultura, con un promedio mensual de 42,606 soles con 75 céntimos y 8 pagos mensuales registrados.`,
                action: { type: 'search_name', target: 'ZUÑIGA' },
                provider: 'motor_semantico_local'
            };
        }

        if (/ricardo|rodriguez malaver/.test(clean)) {
            return {
                success: true,
                reply: `Ricardo Alonso Rodríguez Malaver es el Administrador de la Unidad de Tecnología de la Información con DNI 12345678 y RUC 10123456789.`,
                action: { type: 'search_name', target: 'RODRIGUEZ MALAVER' },
                provider: 'motor_semantico_local'
            };
        }

        if (/eric silva|silva/.test(clean)) {
            return {
                success: true,
                reply: `Eric Silva figura en el padrón de funcionarios de la Gerencia de Administración con cargo de alta responsabilidad ejecutiva.`,
                action: { type: 'search_name', target: 'SILVA' },
                provider: 'motor_semantico_local'
            };
        }

        if (/cuantas ordenes|ordenes registradas|cuantas compras|ordenes de compra|ordenes de servicio/.test(clean)) {
            return {
                success: true,
                reply: `Se registran 5,151 órdenes de compra y de servicio procesadas en el módulo de Logística y Adquisiciones.`,
                action: { type: 'navigate', target: 'view-siga-logistica' },
                provider: 'motor_semantico_local'
            };
        }

        if (/cuantos proveedores|padron de proveedores|empresas contratistas/.test(clean)) {
            return {
                success: true,
                reply: `El padrón maestro cuenta con 1,779 proveedores y contratistas vigentes validados por RUC ante el estado.`,
                action: { type: 'navigate', target: 'view-siga-proveedores' },
                provider: 'motor_semantico_local'
            };
        }

        if (/cuanto personal|cuantos trabajadores|cuantos colaboradores|total personal|cuantos locadores/.test(clean)) {
            return {
                success: true,
                reply: `Actualmente el padrón integral cuenta con 1,899 colaboradores y locadores registrados en las 5 sedes distritales.`,
                action: { type: 'navigate', target: 'view-siga-locadores' },
                provider: 'motor_semantico_local'
            };
        }

        if (/patrimonio|activos fijos|margesi|inventario de bienes/.test(clean)) {
            return {
                success: true,
                reply: `Desplegando el Margesí de Bienes y Patrimonio Institucional del municipio.`,
                action: { type: 'navigate', target: 'view-siga-patrimonio' },
                provider: 'motor_semantico_local'
            };
        }

        if (/cuadro de necesidades|cmn|necesidades multianuales|requerimientos/.test(clean)) {
            return {
                success: true,
                reply: `Abriendo el Cuadro Multianual de Necesidades para la programación de compras y servicios.`,
                action: { type: 'navigate', target: 'view-siga-presupuesto' },
                provider: 'motor_semantico_local'
            };
        }

        if (/siaf|fases siaf|trazabilidad siaf|compromiso|devengado/.test(clean)) {
            return {
                success: true,
                reply: `Mostrando la Trazabilidad y Fases de Ejecución Presupuestaria SIAF.`,
                action: { type: 'navigate', target: 'view-siga-siaf' },
                provider: 'motor_semantico_local'
            };
        }

        // 0.05 TUTOR PEDAGÓGICO, ORIENTACIÓN A PRINCIPIANTES Y PREGUNTAS CURIOSAS
        // A. Saludos amables
        if (/^(?:hola|buenos dias|buenas tardes|buenas noches|que tal|como estas|saludos|hey|alo)$/.test(clean)) {
            return {
                success: true,
                reply: `¡Hola! Soy tu Copiloto C3. Estoy aquí para ayudarte a supervisar el personal, revisar el presupuesto o ubicar las sedes en el mapa. ¿Qué te gustaría explorar primero, el personal o el mapa distrital?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        // B. Primeros pasos / Personas sin conocimiento
        if (/que\s+es\s+esto|que\s+es\s+esta\s+pagina|que\s+sistema\s+es\s+este|de\s+que\s+trata|para\s+que\s+es\s+esta\s+pagina|explicame\s+que\s+es\s+esto/.test(clean)) {
            return {
                success: true,
                reply: `Este es el Centro de Mando Municipal. Aquí puedes supervisar a los ${total} trabajadores, ver en qué sede están ubicados y vigilar el presupuesto. ¿Quieres que te muestre la lista de trabajadores o prefieres ver las sedes en el mapa?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/no\s+entiendo\s+nada|estoy\s+perdido|no\s+se\s+nada|ayudame|ayuda|que\s+hago\s+aca|que\s+hago\s+aqui|por\s+donde\s+empiezo|como\s+empiezo|que\s+tengo\s+que\s+ver\s+primero|explicame\s+con\s+manzanitas|explicame\s+sencillo|ensename\s+a\s+usarlo|ensename/.test(clean)) {
            return {
                success: true,
                reply: `No te preocupes, es muy sencillo. Lo fundamental son 3 cosas: los trabajadores, las sedes en el mapa y el presupuesto. Te sugiero empezar viendo las sedes municipales o el módulo de finanzas. ¿Te abro el mapa distrital ahora mismo?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/quien\s+eres|quien\s+eres\s+tu|que\s+puedes\s+hacer|que\s+te\s+puedo\s+pedir|que\s+puedo\s+hacer\s+aqui|en\s+que\s+me\s+puedes\s+ayudar|para\s+que\s+sirves/.test(clean)) {
            return {
                success: true,
                reply: `Soy tu Copiloto C3. Puedes pedirme buscar trabajadores por nombre o DNI, explicarte diagramas, filtrar áreas o llevarte a cualquier pantalla. ¿Hay algún colaborador que quieras buscar hoy o prefieres ver el presupuesto?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        // C. Conceptos explicados para novatos
        if (/que\s+es\s+(?:un\s+)?kpi|que\s+significa\s+kpi/.test(clean)) {
            return {
                success: true,
                reply: `Un KPI es como el tablero de un carro: te muestra con un solo número cómo va el municipio, por ejemplo cuántos trabajadores tenemos o cuánto dinero nos queda. ¿Te gustaría que te explique las tarjetas de la pantalla principal?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/que\s+es\s+dotacion|que\s+significa\s+dotacion/.test(clean)) {
            return {
                success: true,
                reply: `Dotación es simplemente la cantidad de personas o trabajadores asignados a un lugar. Por ejemplo, tu área con mayor dotación es ${topArea} con ${topAreaCount} trabajadores. ¿Quieres ver quiénes trabajan en ella?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/que\s+es\s+(?:el\s+)?padron|que\s+significa\s+padron/.test(clean)) {
            return {
                success: true,
                reply: `El padrón es la lista oficial donde están registrados todos los trabajadores con su cargo, sede y DNI. Tenemos ${total} colaboradores en total. ¿Quieres que te abra el directorio para ver la lista?`,
                action: { type: 'show_all_personal' },
                provider: 'motor_semantico_local'
            };
        }

        if (/que\s+es\s+una\s+sede|que\s+son\s+las\s+sedes/.test(clean)) {
            return {
                success: true,
                reply: `Las sedes son los locales físicos donde labora el personal, como la Base Central o el Palacio Municipal. Tenemos ${Object.keys(sedesMap).length} sedes registradas. ¿Te gustaría verlas ubicadas en el mapa satelital?`,
                action: { type: 'navigate', target: 'view-ubicaciones' },
                provider: 'motor_semantico_local'
            };
        }

        if (/que\s+significan\s+los\s+colores|por\s+que\s+hay\s+(?:color\s+)?(?:rojo|verde|ambar)/.test(clean)) {
            return {
                success: true,
                reply: `El verde indica metas cumplidas y presupuesto disponible, mientras que el ámbar o rojo alerta sobre áreas que requieren mayor atención o recursos. ¿Qué cifra o color te llama la atención en la pantalla?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        // D. Miedo a equivocarse y dudas prácticas
        if (/que\s+pasa\s+si\s+me\s+equivoco|puedo\s+borrar\s+algo|se\s+puede\s+romper|pasa\s+algo\s+si\s+toco/.test(clean)) {
            return {
                success: true,
                reply: `Tranquilo, no puedes romper nada. El sistema tiene una bitácora de auditoría que guarda un historial de cada movimiento para que todo esté protegido. ¿Quieres que te enseñe cómo registrar a alguien sin miedo?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/como\s+busco\s+a\s+alguien\s+si\s+no\s+se\s+su\s+dni|no\s+se\s+el\s+dni/.test(clean)) {
            return {
                success: true,
                reply: `No necesitas saber su DNI, sólo dime su nombre en voz alta, por ejemplo: 'dónde trabaja Patricia Vargas', y yo te lo busco al instante. ¿Quieres probar buscando a algún trabajador ahora mismo?`,
                action: { type: 'navigate', target: 'view-personal' },
                provider: 'motor_semantico_local'
            };
        }

        if (/puedo\s+imprimir|puedo\s+descargar|se\s+puede\s+guardar|como\s+lo\s+guardo|descargar\s+en\s+excel/.test(clean)) {
            return {
                success: true,
                reply: `¡Sí! En la tabla de Personal tienes un botón verde que dice 'Exportar CSV' para descargar la lista completa y abrirla en Excel. Te llevo a la tabla para que lo veas. ¿Quieres que te muestre cómo usarlo?`,
                action: { type: 'navigate', target: 'view-personal' },
                provider: 'motor_semantico_local'
            };
        }

        if (/quien\s+es\s+el\s+jefe|quien\s+manda|quien\s+dirige/.test(clean)) {
            return {
                success: true,
                reply: `La dirección general la ejercen la Alcaldía y la Gerencia Municipal, seguidas por las subgerencias de cada área operativa. ¿Te gustaría ver el ranking de cargos en Analíticas?`,
                action: { type: 'navigate', target: 'view-analiticas' },
                provider: 'motor_semantico_local'
            };
        }

        if (/donde\s+veo\s+(?:los\s+sueldos|la\s+plata|el\s+dinero)|cuanto\s+dinero\s+hay/.test(clean)) {
            return {
                success: true,
                reply: `Todo el dinero, los gastos ejecutados y el saldo en caja se supervisan en Finanzas. Te abro la pantalla ahora mismo. ¿Quieres saber cuánto dinero queda disponible en caja?`,
                action: { type: 'navigate', target: 'view-finanzas' },
                provider: 'motor_semantico_local'
            };
        }

        // E. Recomendaciones proactivas y curiosidad
        if (/que\s+me\s+recomiendas|que\s+puedo\s+hacer|sorprendeme|dame\s+un\s+consejo|que\s+hacemos/.test(clean)) {
            return {
                success: true,
                reply: `Te recomiendo revisar ${topArea}, que concentra la mayor fuerza operativa (${topAreaCount} personas), y luego comprobar si tienen saldo en Finanzas. ¿Te gustaría que vayamos primero a las analíticas o a finanzas?`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        if (/dame\s+un\s+tour|hazme\s+un\s+tour|recorrido|guiame|paseo|recorrido\s+guiado/.test(clean)) {
            return {
                success: true,
                reply: `¡Excelente idea! Empecemos por el Directorio de Personal para que conozcas al equipo, luego el Mapa de Sedes y al final Finanzas. Te llevo ahora mismo al Directorio. ¿Estás listo?`,
                action: { type: 'navigate', target: 'view-personal' },
                provider: 'motor_semantico_local'
            };
        }

        // F. Respuestas a preguntas de seguimiento
        if (/^(?:el\s+mapa|ver\s+el\s+mapa|muestrame\s+el\s+mapa|las\s+sedes|vamos\s+al\s+mapa)$/.test(clean)) {
            return {
                success: true,
                reply: `Aquí tienes el Centro Geoespacial con las ${Object.keys(sedesMap).length} bases mapeadas y los 3 sectores de patrullaje. ¿Te gustaría que te muestre los efectivos de seguridad o los de limpieza?`,
                action: { type: 'navigate', target: 'view-ubicaciones' },
                provider: 'motor_semantico_local'
            };
        }

        if (/^(?:el\s+personal|los\s+trabajadores|la\s+lista|vamos\s+al\s+personal|ver\s+el\s+personal)$/.test(clean)) {
            return {
                success: true,
                reply: `Mostrando el directorio con los ${total} colaboradores. ¿Buscas a alguien de Seguridad Ciudadana o de Limpieza Pública?`,
                action: { type: 'show_all_personal' },
                provider: 'motor_semantico_local'
            };
        }

        if (/^(?:el\s+presupuesto|las\s+finanzas|vamos\s+a\s+finanzas|ver\s+finanzas|dinero)$/.test(clean)) {
            return {
                success: true,
                reply: `Abriendo Finanzas. Presupuesto anual: 4 millones 500 mil soles, con 2 millones 649 mil disponibles en caja. ¿Quieres revisar la lista de gastos recientes?`,
                action: { type: 'navigate', target: 'view-finanzas' },
                provider: 'motor_semantico_local'
            };
        }

        if (/^(?:las\s+analiticas|los\s+graficos|los\s+diagramas|vamos\s+a\s+analiticas)$/.test(clean)) {
            return {
                success: true,
                reply: `Abriendo Analíticas. Aquí ves el ranking de cargos y la matriz de sedes. ¿Quieres que te explique algún gráfico en particular?`,
                action: { type: 'navigate', target: 'view-analiticas' },
                provider: 'motor_semantico_local'
            };
        }

        if (/^(?:si|claro|por\s+favor|dale|de\s+acuerdo|adelante)$/.test(clean)) {
            return {
                success: true,
                reply: `¡Listo! Te llevo al mapa de sedes municipales para empezar a explorar.`,
                action: { type: 'navigate', target: 'view-ubicaciones' },
                provider: 'motor_semantico_local'
            };
        }

        // 0.1 EXPLICACIÓN DE DIAGRAMAS / QUÉ VES EN ESE DIAGRAMA
        const isDetallado = /mas detalle|con detalle|mas largo|a fondo|extiendete|amplia|profund|explicame bien|al detalle|detallad/.test(clean);
        const esConsultaDiagrama = (
            /(?:que\s+ves\s+en\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|cuadro|mapa))/.test(clean) ||
            /(?:explicame\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|mapa))/.test(clean) ||
            /(?:que\s+(?:muestra|dice|hay\s+en)\s+(?:este|ese|aquel|el)\s+(?:diagrama|grafico|grafica|matriz|mapa))/.test(clean) ||
            /(?:que\s+ves\s+ahi)|(?:que\s+ves\s+aca)|(?:que\s+ves\s+en\s+pantalla)/.test(clean) ||
            /(?:diagrama|grafico|grafica)\s+de\s+(?:areas?|sedes?|cargos?|matriz|densidad|capacidad)/.test(clean) ||
            /(?:que\s+significa\s+(?:este|ese)\s+(?:diagrama|grafico))/.test(clean)
        );
        if (esConsultaDiagrama) {
            const vid = context.activeSectionId || 'view-dashboard';
            const pideArea = /area|areas/.test(clean);
            const pideSede = /sede|sedes/.test(clean);
            const pideCargo = /cargo|cargos/.test(clean);
            const pideMatriz = /matriz|densidad|calor/.test(clean);

            if (pideArea || (vid === 'view-dashboard' && !pideSede)) {
                const pct = total > 0 ? Math.round((topAreaCount / total) * 100) : 0;
                return {
                    success: true,
                    reply: isDetallado
                        ? `En el diagrama de áreas veo que ${topArea} concentra la mayor dotación con ${topAreaCount} trabajadores (${pct}%), seguida de otras divisiones orgánicas que completan los ${total} colaboradores activos.`
                        : `En este diagrama veo que el área líder es ${topArea} con ${topAreaCount} colaboradores (${pct}% de la dotación).`,
                    action: { type: 'navigate', target: 'view-dashboard' },
                    provider: 'motor_semantico_local'
                };
            }
            if (pideSede) {
                const pct = total > 0 ? Math.round((topSedeCount / total) * 100) : 0;
                return {
                    success: true,
                    reply: isDetallado
                        ? `En el diagrama de sedes veo que ${topSede} encabeza el despliegue con ${topSedeCount} efectivos (${pct}%), distribuyéndose el resto en las demás bases distritales.`
                        : `En el diagrama de sedes veo que la base principal es ${topSede} con ${topSedeCount} colaboradores.`,
                    action: { type: 'navigate', target: 'view-dashboard' },
                    provider: 'motor_semantico_local'
                };
            }
            if (pideCargo || vid === 'view-analiticas') {
                const topCr = context.topCargo || 'Seguridad Ciudadana';
                const topCrC = context.topCargoCount || 0;
                return {
                    success: true,
                    reply: isDetallado
                        ? `En el módulo de analíticas veo que el cargo con mayor presencia es ${topCr} con ${topCrC} colaboradores, junto con la matriz de asignación por sedes municipales.`
                        : `En este diagrama de analíticas veo que el puesto predominante es ${topCr} con ${topCrC} colaboradores.`,
                    action: { type: 'navigate', target: 'view-analiticas' },
                    provider: 'motor_semantico_local'
                };
            }
            if (pideMatriz) {
                return {
                    success: true,
                    reply: `En la matriz de densidad veo el cruce entre áreas y sedes físicas, con mayor concentración en ${topSede}.`,
                    action: { type: 'navigate', target: 'view-analiticas' },
                    provider: 'motor_semantico_local'
                };
            }
            return {
                success: true,
                reply: `En este diagrama veo que el área líder es ${topArea} con ${topAreaCount} trabajadores y la sede principal es ${topSede} con ${topSedeCount} efectivos.`,
                action: { type: 'none' },
                provider: 'motor_semantico_local'
            };
        }

        // 0.2 GUÍA INTERACTIVA DEL SISTEMA (DÓNDE VER, PARA QUÉ SIRVE, CÓMO SE USA)
        if (/donde\s+(?:puedo\s+ver|veo|esta|encuentro|ubico)/.test(clean)) {
            if (/presupuesto|gasto|gastos|saldo|dinero|finanza|ejecucion/.test(clean)) {
                return { success: true, reply: 'En el módulo de Finanzas. Te abro la vista ahora mismo.', action: { type: 'navigate', target: 'view-finanzas' }, provider: 'motor_semantico_local' };
            }
            if (/mapa|sede|sedes|base|bases|ubicaci|sector|cuadrante/.test(clean)) {
                return { success: true, reply: 'En el Centro Geoespacial. Desplegando el mapa de sedes municipales.', action: { type: 'navigate', target: 'view-ubicaciones' }, provider: 'motor_semantico_local' };
            }
            if (/personal|trabajador|colaborador|nomina|todos los que trabajan/.test(clean)) {
                return { success: true, reply: `En el Directorio de Personal Municipal. Mostrando todos los colaboradores.`, action: { type: 'show_all_personal' }, provider: 'motor_semantico_local' };
            }
            if (/grafic|diagrama|analitica|cargo|matriz|estadistic/.test(clean)) {
                return { success: true, reply: 'En la sección de Analíticas de Dotación y Especialidades.', action: { type: 'navigate', target: 'view-analiticas' }, provider: 'motor_semantico_local' };
            }
            if (/historial|auditoria|cambio|evento|bitacora/.test(clean)) {
                return { success: true, reply: 'En el módulo de Historial y Auditoría Central.', action: { type: 'navigate', target: 'view-historial' }, provider: 'motor_semantico_local' };
            }
            if (/notificacion|aviso|alerta/.test(clean)) {
                return { success: true, reply: 'En la campana en la barra superior derecha. Abriendo notificaciones.', action: { type: 'open_notifications' }, provider: 'motor_semantico_local' };
            }
            if (/editor|builder/.test(clean)) {
                return { success: true, reply: 'En el Editor de Dashboard. Te dirijo al builder.', action: { type: 'navigate_builder' }, provider: 'motor_semantico_local' };
            }
        }

        if (/para que\s+(?:sirve|es)/.test(clean)) {
            if (/editor|builder/.test(clean)) {
                return { success: true, reply: 'El Editor sirve para cambiar tipos de diagramas, reorganizar paneles y personalizar métricas visuales.', action: { type: 'none' }, provider: 'motor_semantico_local' };
            }
            if (/matriz|densidad|calor/.test(clean)) {
                return { success: true, reply: 'La Matriz de Densidad sirve para ver cuántos colaboradores de cada área están asignados físicamente a cada sede.', action: { type: 'navigate', target: 'view-analiticas' }, provider: 'motor_semantico_local' };
            }
            if (/mapa|geoespacial/.test(clean)) {
                return { success: true, reply: 'El Centro Geoespacial sirve para monitorear la ubicación satelital de las bases y los cuadrantes distritales.', action: { type: 'navigate', target: 'view-ubicaciones' }, provider: 'motor_semantico_local' };
            }
            if (/finanzas|presupuesto/.test(clean)) {
                return { success: true, reply: 'Sirve para supervisar la ejecución presupuestal anual, saldo disponible y balance de egresos.', action: { type: 'navigate', target: 'view-finanzas' }, provider: 'motor_semantico_local' };
            }
            if (/historial|auditoria/.test(clean)) {
                return { success: true, reply: 'Sirve para auditar cronológicamente cada alta, cambio o eliminación realizada en el padrón.', action: { type: 'navigate', target: 'view-historial' }, provider: 'motor_semantico_local' };
            }
            if (/sincronizar|actualizar/.test(clean)) {
                return { success: true, reply: 'Sirve para recargar en vivo los datos del padrón y refrescar todos los diagramas al instante.', action: { type: 'none' }, provider: 'motor_semantico_local' };
            }
            if (/asistente|voz|comando/.test(clean)) {
                return { success: true, reply: 'Sirvo para responder preguntas del personal, explicar diagramas, filtrar datos y guiarte en el uso del sistema.', action: { type: 'none' }, provider: 'motor_semantico_local' };
            }
        }

        if (/como\s+(?:uso|se\s+usa|utilizo|hago|funciona)/.test(clean)) {
            if (/buscar|buscador|busco/.test(clean)) {
                return { success: true, reply: 'Escribe el DNI o nombre en la barra superior, o simplemente pídeme por voz el colaborador que deseas encontrar.', action: { type: 'navigate', target: 'view-personal' }, provider: 'motor_semantico_local' };
            }
            if (/mapa/.test(clean)) {
                return { success: true, reply: 'Haz clic en cualquier base para ver su personal, o filtra por seguridad o limpieza con los botones flotantes.', action: { type: 'navigate', target: 'view-ubicaciones' }, provider: 'motor_semantico_local' };
            }
            if (/nuevo personal|registrar|agregar/.test(clean)) {
                return { success: true, reply: 'Pulsa el botón Nuevo Personal o dímelo por voz para abrir el formulario y registrar los datos.', action: { type: 'new_personal' }, provider: 'motor_semantico_local' };
            }
            if (/exportar|csv/.test(clean)) {
                return { success: true, reply: 'Usa el botón verde Exportar CSV en el Directorio o Historial para descargar la tabla en Excel.', action: { type: 'navigate', target: 'view-personal' }, provider: 'motor_semantico_local' };
            }
            if (/editor|builder/.test(clean)) {
                return { success: true, reply: 'En el Builder puedes cambiar los tipos de gráfico con la barra superior y arrastrar los paneles para ordenarlos.', action: { type: 'navigate_builder' }, provider: 'motor_semantico_local' };
            }
        }

        // 0.3 Búsqueda y consultas detalladas de colaboradores (Ana Cruz López, Patricia Vargas, etc.)
        const colaborador = this._findCollaboratorInStore(clean, context);
        if (colaborador) {
            return {
                success: true,
                reply: colaborador.reply,
                action: colaborador.action,
                provider: 'motor_semantico_local'
            };
        }

        // 1. Detección de DNI (8 dígitos)
        const dniMatch = clean.match(/\b\d{8}\b/);
        if (dniMatch) {
            const dni = dniMatch[0];
            return {
                success: true,
                reply: `Consultando la ficha del colaborador con DNI ${dni}.`,
                action: { type: 'search_dni', target: dni },
                provider: 'motor_semantico_local'
            };
        }

        // 1.1 Control del Panel Izquierdo / Barra Lateral
        if (/panel izquierdo|desplieg|abrir panel|cerrar panel|ocultar panel|sidebar|menu lateral|barra lateral/.test(clean)) {
            return {
                success: true,
                reply: 'Alternando el despliegue del panel lateral de navegación.',
                action: { type: 'toggle_sidebar', target: 'toggle' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.2 Notificaciones
        if (/notificacion|notificaciones|aviso|avisos|alerta|alertas/.test(clean)) {
            return {
                success: true,
                reply: 'Desplegando el panel de avisos y notificaciones operativas.',
                action: { type: 'open_notifications', target: 'toggle' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.3 Nuevo Colaborador / Alta
        if (/nuevo colaborador|agregar personal|nuevo personal|registrar colaborador|dar de alta/.test(clean)) {
            return {
                success: true,
                reply: 'Abriendo el formulario para registrar un nuevo colaborador.',
                action: { type: 'new_personal', target: 'open' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.4 Editor de Dashboard
        if (/editor|builder|editar dashboard|editar tablero|disenar dashboard/.test(clean)) {
            return {
                success: true,
                reply: 'Abriendo el módulo de edición y personalización de diagramas.',
                action: { type: 'navigate_builder', target: 'builder.html' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.5 Recomendaciones Estratégicas y Asesoría
        if (/recomien|sugiere|sugerencia|consejo|que opinas|que sugieres|que recomiendas|recomendaciones/.test(clean)) {
            const pctTop = total > 0 ? Math.round((topAreaCount / total) * 100) : 0;
            return {
                success: true,
                reply: `Te recomiendo supervisar la dotación en ${topArea}, que concentra el ${pctTop} por ciento del personal. También sugiero revisar el mapa para validar la cobertura en cada cuadrante municipal.`,
                action: { type: 'navigate', target: 'view-analiticas' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.6 Conteo y Listado de Áreas (incluyendo variaciones de transcripción como "remedios cuántas áreas")
        if (/cuantas areas|que areas|todas las areas|lista de areas|areas tengo|numero de areas/.test(clean)) {
            const totalAreas = Object.keys(areasMap).length;
            const topTres = Object.keys(areasMap).slice(0, 3).join(', ');
            return {
                success: true,
                reply: `Tienes registradas ${totalAreas} áreas orgánicas en el municipio. Las principales por dotación son: ${topTres}.`,
                action: { type: 'navigate', target: 'view-analiticas' },
                provider: 'motor_semantico_local'
            };
        }

        // 1.7 Saldo Disponible, Presupuesto y Finanzas
        if (/saldo|saldo disponible|presupuesto|dinero|cuanto saldo|cuanto presupuesto|ejecucion|planilla/.test(clean)) {
            return {
                success: true,
                reply: 'Desplegando el módulo de finanzas y presupuesto municipal. Aquí puedes verificar el saldo presupuestario disponible y la ejecución de la planilla.',
                action: { type: 'navigate', target: 'view-finanzas' },
                provider: 'motor_semantico_local'
            };
        }

        // 2. Navegación a Vistas
        if (/mapa|ubicaci|satelit|geospacial|bases|cuadrante/.test(clean)) {
            return {
                success: true,
                reply: 'Desplegando el Centro Geoespacial y mapa de sedes municipales.',
                action: { type: 'navigate', target: 'view-ubicaciones' },
                provider: 'motor_semantico_local'
            };
        }
        if (/analitica|grafic|estadistic|dotacion|diagrama|tendencia/.test(clean)) {
            return {
                success: true,
                reply: 'Abriendo el módulo de analíticas y diagramas de dotación del personal.',
                action: { type: 'navigate', target: 'view-analiticas' },
                provider: 'motor_semantico_local'
            };
        }
        if (/personal|directorio|colaborador|nomina|trabajador|lista de personal|padron/.test(clean) && /ver|mostrar|abrir|ir|desplegar|tabla/.test(clean)) {
            return {
                success: true,
                reply: 'Mostrando el directorio operativo del personal municipal.',
                action: { type: 'navigate', target: 'view-personal' },
                provider: 'motor_semantico_local'
            };
        }
        if (/historial|auditoria|registro|bitacora|actividad|cambios?|modificac(?:ion|iones)?|logs?|quien\s+(?:hizo|cambio|borro|edito|agrego)/.test(clean)) {
            return {
                success: true,
                reply: 'Accediendo a la Bitácora de Auditoría y Modificaciones SIGA. Aquí puedes auditar todas las operaciones de todos los años fiscales realizadas exclusivamente por Administradores.',
                action: { type: 'navigate', target: 'view-historial' },
                provider: 'motor_semantico_local'
            };
        }
        if (/finanza|presupuesto|gasto|planilla|costo/.test(clean)) {
            return {
                success: true,
                reply: 'Desplegando la sección de presupuesto municipal y planilla.',
                action: { type: 'navigate', target: 'view-finanzas' },
                provider: 'motor_semantico_local'
            };
        }
        if (/inicio|mando|general|panel principal|dashboard|tablero/.test(clean)) {
            return {
                success: true,
                reply: 'Regresando a la vista principal del Centro de Mando General.',
                action: { type: 'navigate', target: 'view-dashboard' },
                provider: 'motor_semantico_local'
            };
        }

        // 3. Tema visual
        if (/modo oscuro|tema oscuro|modo noche/.test(clean)) {
            return {
                success: true,
                reply: 'Cambiando a modo oscuro táctico.',
                action: { type: 'theme', target: 'dark' },
                provider: 'motor_semantico_local'
            };
        }
        if (/modo claro|tema claro|modo dia/.test(clean)) {
            return {
                success: true,
                reply: 'Cambiando a modo claro.',
                action: { type: 'theme', target: 'light' },
                provider: 'motor_semantico_local'
            };
        }

        // 4. Actualización / Sincronización
        if (/actualiz|sincroniz|recarg|refresc/.test(clean)) {
            return {
                success: true,
                reply: 'Sincronizando el padrón municipal en tiempo real.',
                action: { type: 'refresh', target: 'all' },
                provider: 'motor_semantico_local'
            };
        }

        // 5. Consultas de Mayor Concentración / Ranking
        if (/sede con mas|mayor concentracion|sede principal|sede mas grande|donde hay mas/.test(clean)) {
            const pct = total > 0 ? Math.round((topSedeCount / total) * 100) : 0;
            return {
                success: true,
                reply: `La sede con mayor concentración es ${topSede}, con ${topSedeCount} colaboradores, lo que representa el ${pct} por ciento de la dotación.`,
                action: { type: 'filter_sede', target: topSede },
                provider: 'motor_semantico_local'
            };
        }
        if (/area con mas|mayor personal|mayor dotacion|area mas grande/.test(clean)) {
            const pct = total > 0 ? Math.round((topAreaCount / total) * 100) : 0;
            return {
                success: true,
                reply: `El área con mayor personal es ${topArea}, contando con ${topAreaCount} trabajadores activos, equivalente al ${pct} por ciento del total.`,
                action: { type: 'filter_area', target: topArea },
                provider: 'motor_semantico_local'
            };
        }

        // 6. Consultas por Área específica
        for (const [areaName, count] of Object.entries(areasMap)) {
            const areaNorm = areaName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const keywords = areaNorm.split(' ').filter(w => w.length > 3 && !['gerencia', 'subgerencia', 'unidad', 'oficina', 'area', 'para', 'municipal'].includes(w));
            const matches = keywords.some(k => clean.includes(k));
            if (matches && (/cuanto|hay|gente|personal|trabajador|colaborador|empleado|quien|tiene/.test(clean) || clean.length < 30)) {
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return {
                    success: true,
                    reply: `En el área de ${areaName} hay ${count} colaboradores registrados, representando el ${pct} por ciento del padrón municipal.`,
                    action: { type: 'filter_area', target: areaName },
                    provider: 'motor_semantico_local'
                };
            }
        }

        // 7. Consultas por Sede específica
        for (const [sedeName, count] of Object.entries(sedesMap)) {
            const sedeNorm = sedeName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const keywords = sedeNorm.split(' ').filter(w => w.length > 3 && !['sede', 'base', 'municipal'].includes(w));
            const matches = keywords.some(k => clean.includes(k));
            if (matches && (/cuanto|hay|gente|personal|trabajador|colaborador|empleado|base/.test(clean) || clean.length < 30)) {
                return {
                    success: true,
                    reply: `La base ${sedeName} cuenta con ${count} efectivos asignados.`,
                    action: { type: 'filter_sede', target: sedeName },
                    provider: 'motor_semantico_local'
                };
            }
        }

        // 8. Descargar / Exportar archivo Excel o CSV
        if (/(?:descarg|export|bajar|guardar|sacar|generar)/.test(clean) && /(?:excel|csv|archivo|padron|planilla|tabla|datos)/.test(clean)) {
            return {
                success: true,
                reply: 'Descargando el archivo de Excel con el padrón de colaboradores inmediatamente.',
                action: { type: 'export_csv' },
                provider: 'openjarvis_c3_local'
            };
        }

        // 8.1 Lectura de opciones y botones en pantalla
        if (/(?:que\s+opciones\s+hay|cuales\s+son\s+las\s+opciones|que\s+opciones\s+tengo|que\s+botones\s+hay|que\s+botones\s+tengo|leeme\s+las\s+opciones|dime\s+las\s+opciones|que\s+puedo\s+hacer|que\s+funciones\s+hay|leeme\s+los\s+botones|opciones\s+disponibles)/.test(clean)) {
            const vista = context.vistaActiva || 'Mando General';
            if (vista.includes('Personal')) {
                return {
                    success: true,
                    reply: 'En el Directorio de Personal tienes las opciones: Botón Nuevo Personal para registrar colaboradores, Botón Exportar CSV a Excel, Botón Recargar tabla, filtros desplegables de Sede y Área, y buscador por DNI o nombre.',
                    action: { type: 'none' },
                    provider: 'openjarvis_c3_local'
                };
            }
            if (vista.includes('Ubicaciones') || vista.includes('Mapa') || vista.includes('Geoespacial')) {
                return {
                    success: true,
                    reply: 'En el Centro Geoespacial tienes las opciones: Filtro de bases de Seguridad Ciudadana, Limpieza Pública, Administrativos, Todo el Personal, y botones para delimitar Sectores y perímetro distrital.',
                    action: { type: 'none' },
                    provider: 'openjarvis_c3_local'
                };
            }
            if (vista.includes('Historial') || vista.includes('Auditoría')) {
                return {
                    success: true,
                    reply: 'En el Historial tienes las opciones: Botón Exportar Auditoría a CSV, Botón Actualizar Historial, filtro por tipo de acción y buscador cronológico de eventos.',
                    action: { type: 'none' },
                    provider: 'openjarvis_c3_local'
                };
            }
            return {
                success: true,
                reply: 'En el Centro de Mando tienes los botones: Actualizar Padrón, Ver Analíticas, Notificaciones, Modo Oscuro o Claro, Editor de Dashboard y acceso a las vistas de Personal, Mapa, Historial y Finanzas.',
                action: { type: 'none' },
                provider: 'openjarvis_c3_local'
            };
        }

        // 9. Consulta de Total General (solo si el usuario pregunta explícitamente cuántos hay)
        if (/total personal|cuantos hay|cuanto personal|cuantos somos|cuantos trabajadores|cuantos empleados|plantilla|dotacion/.test(clean)) {
            return {
                success: true,
                reply: `Actualmente el padrón cuenta con un total de ${total} colaboradores en servicio activo, distribuidos en ${Object.keys(sedesMap).length} sedes operativas.`,
                action: { type: 'none' },
                provider: 'openjarvis_c3_local'
            };
        }

        // 10. Resumen / Situación General
        if (/resumen|situacion|como estamos|estado|informe|reporte|panorama/.test(clean)) {
            return {
                success: true,
                reply: `El reporte general indica que la mayor dotación está en ${topArea} con ${topAreaCount} efectivos, y la sede principal de operaciones es ${topSede}.`,
                action: { type: 'navigate', target: 'view-dashboard' },
                provider: 'openjarvis_c3_local'
            };
        }

        // 11. Respuesta abierta por defecto (Acción orientada, sin repetir los 200 trabajadores)
        return {
            success: true,
            reply: `Comando C3 listo. No encontré una acción específica para esa frase. Puedes pedirme: leer las opciones en pantalla, descargar el archivo de Excel, abrir el mapa o pulsar cualquier botón.`,
            action: { type: 'none' },
            provider: 'openjarvis_c3_local',
            hint: 'Inicia OpenJarvis en tu PC con: jarvis gui para razonamiento LLM libre.'
        };
    }

}

module.exports = new SemanticEngine();
