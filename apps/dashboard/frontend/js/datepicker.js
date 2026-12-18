/**
 * ============================================================================
 * CONTROLADOR AVANZADO DE RANGO DE FECHAS & CALENDARIO INTERACTIVO (C3)
 * Basado en la especificación UI/UX (calendario.png):
 * - Selección por Clic y Selección por Arrastre (Drag & Drop Range)
 * - Múltiples instancias independientes adaptadas a cada módulo de datos
 * - Grid de Años (2018-2030), Presets rápidos y eventos reactivos
 * ============================================================================
 */
(function() {
    'use strict';

    class C3DatePickerInstance {
        constructor(config = {}) {
            this.wrapper = typeof config.wrapper === 'string' ? document.querySelector(config.wrapper) : config.wrapper;
            if (!this.wrapper) return;

            this.context = config.context || 'global';
            this.onApplyCallback = config.onApply || null;

            this.monthNamesES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
            this.monthFullNamesES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            this.weekDaysES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

            // Año y mes en vista
            const now = new Date();
            this.currentYear = now.getFullYear();
            this.currentMonth = now.getMonth();
            this.viewYear = config.initialYear || this.currentYear;
            this.viewMonth = config.initialMonth !== undefined ? config.initialMonth : this.currentMonth;

            // Rango predeterminado independiente
            this.activePreset = config.defaultPreset || 'this_week';
            const initialRange = this.calcPresetRange(this.activePreset);
            this.startDate = initialRange.start;
            this.endDate = initialRange.end;

            // Variables de arrastre y selección interactiva
            this.tempStartDate = new Date(this.startDate);
            this.tempEndDate = new Date(this.endDate);
            this.isDragging = false;
            this.dragAnchorDate = null;
            this.isPickingEnd = false;
            this.isYearGridOpen = false;

            this.setupDOM();
            this.bindEvents();
            this.updateTriggerDisplay();
        }

        setupDOM() {
            this.trigger = this.wrapper.querySelector('.c3-datepicker-trigger');
            this.popover = this.wrapper.querySelector('.c3-datepicker-popover');
            this.displayLabel = this.wrapper.querySelector('.c3-date-range-display');

            if (!this.displayLabel && this.trigger) {
                this.displayLabel = this.trigger.querySelector('span');
            }

            if (!this.popover) {
                this.popover = document.createElement('div');
                this.popover.className = 'c3-datepicker-popover';
                this.popover.setAttribute('role', 'dialog');
                this.popover.setAttribute('aria-modal', 'true');
                this.wrapper.appendChild(this.popover);
            }
        }

        calcPresetRange(presetKey) {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            let start = new Date(today);
            let end = new Date(today);

            switch (presetKey) {
                case 'today':
                    break;
                case 'this_week': {
                    const day = today.getDay();
                    const diffToMon = (day === 0 ? -6 : 1) - day;
                    start.setDate(today.getDate() + diffToMon);
                    end = new Date(start);
                    end.setDate(start.getDate() + 6);
                    break;
                }
                case 'last_7_days':
                    start.setDate(today.getDate() - 6);
                    break;
                case 'this_month':
                    start = new Date(today.getFullYear(), today.getMonth(), 1);
                    end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                    break;
                case 'last_30_days':
                    start.setDate(today.getDate() - 29);
                    break;
                case 'last_month':
                    start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                    end = new Date(today.getFullYear(), today.getMonth(), 0);
                    break;
                case 'last_3_months':
                    start = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
                    break;
                case 'last_6_months':
                    start = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate());
                    break;
                default:
                    break;
            }
            return { start, end };
        }

        bindEvents() {
            this.trigger?.addEventListener('click', (e) => {
                e.stopPropagation();
                // Cerrar otros popovers abiertos en la página
                document.querySelectorAll('.c3-datepicker-wrapper.is-open').forEach(w => {
                    if (w !== this.wrapper) w.classList.remove('is-open');
                });
                this.togglePopover();
            });

            this.popover?.addEventListener('click', (e) => {
                e.stopPropagation();
            });

            document.addEventListener('click', (e) => {
                if (this.wrapper && !this.wrapper.contains(e.target)) {
                    this.closePopover();
                }
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.wrapper.classList.contains('is-open')) {
                    this.closePopover();
                }
            });

            // Soporte global para soltar arrastre fuera de la celda
            window.addEventListener('mouseup', () => {
                if (this.isDragging) {
                    this.isDragging = false;
                    this.renderCalendar();
                }
            });
        }

        togglePopover() {
            if (this.wrapper.classList.contains('is-open')) {
                this.closePopover();
            } else {
                this.openPopover();
            }
        }

        openPopover() {
            this.tempStartDate = new Date(this.startDate);
            this.tempEndDate = new Date(this.endDate);
            this.viewYear = this.tempStartDate.getFullYear();
            this.viewMonth = this.tempStartDate.getMonth();
            this.isYearGridOpen = false;
            this.isDragging = false;
            this.isPickingEnd = false;
            this.wrapper.classList.add('is-open');
            this.renderCalendar();
        }

        closePopover() {
            this.wrapper.classList.remove('is-open');
            this.isYearGridOpen = false;
            this.isDragging = false;
        }

        renderCalendar() {
            if (!this.popover) return;

            const monthName = this.monthFullNamesES[this.viewMonth];
            const rangeStr = this.formatRange(this.tempStartDate, this.tempEndDate);

            this.popover.innerHTML = `
                <div class="c3-dp-title">Seleccionar Período · <span style="font-weight: 400; font-size: 11.5px; color: var(--text-muted);">${this.getContextTitle()}</span></div>

                <!-- Presets Rápidos -->
                <div class="c3-dp-presets">
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'today' ? 'active' : ''}" data-preset="today">Hoy</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'this_week' ? 'active' : ''}" data-preset="this_week">Esta Semana</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'last_7_days' ? 'active' : ''}" data-preset="last_7_days">Últimos 7 días</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'this_month' ? 'active' : ''}" data-preset="this_month">Este Mes</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'last_30_days' ? 'active' : ''}" data-preset="last_30_days">Últimos 30 días</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'last_month' ? 'active' : ''}" data-preset="last_month">Mes Anterior</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'last_3_months' ? 'active' : ''}" data-preset="last_3_months">Últimos 3 Meses</button>
                    <button type="button" class="c3-dp-preset-btn ${this.activePreset === 'last_6_months' ? 'active' : ''}" data-preset="last_6_months">Últimos 6 Meses</button>
                </div>

                <!-- Barra de Navegación de Mes & Selector de Año -->
                <div class="c3-dp-month-bar">
                    <div class="c3-dp-nav-group">
                        <button type="button" class="c3-dp-nav-btn c3-prev-month" title="Mes anterior">
                            <i class="fa-solid fa-chevron-left"></i>
                        </button>
                        <span class="c3-dp-month-label">${monthName}</span>
                        <button type="button" class="c3-dp-nav-btn c3-next-month" title="Mes siguiente">
                            <i class="fa-solid fa-chevron-right"></i>
                        </button>
                    </div>

                    <div style="position: relative;">
                        <button type="button" class="c3-dp-year-trigger ${this.isYearGridOpen ? 'active' : ''}">
                            <span>${this.viewYear}</span>
                            <i class="fa-solid fa-chevron-down"></i>
                        </button>
                        <div class="c3-dp-year-grid-popover" style="display: ${this.isYearGridOpen ? 'grid' : 'none'};">
                            ${this.renderYearOptions()}
                        </div>
                    </div>
                </div>

                <!-- Cabecera de días de la semana -->
                <div class="c3-dp-weekdays">
                    ${this.weekDaysES.map(d => `<div class="c3-dp-weekday">${d}</div>`).join('')}
                </div>

                <!-- Grid de Días con soporte Arrastre + Clic -->
                <div class="c3-dp-days-grid ${this.isDragging ? 'is-dragging' : ''}">
                    ${this.renderDaysGrid()}
                </div>

                <!-- Footer con Rango y Acciones -->
                <div class="c3-dp-footer">
                    <div class="c3-dp-footer-range">
                        Rango: <strong class="c3-dp-footer-text">${rangeStr}</strong>
                    </div>
                    <div class="c3-dp-footer-actions">
                        <button type="button" class="c3-dp-btn-cancel">Cancelar</button>
                        <button type="button" class="c3-dp-btn-apply">Aplicar</button>
                    </div>
                </div>
            `;

            this.attachCalendarListeners();
        }

        getContextTitle() {
            switch (this.context) {
                case 'finanzas': return 'Presupuesto & Finanzas';
                case 'logistica': return 'Órdenes de Compra & Servicios';
                case 'locadores': return 'Nómina & Pagos de Locadores';
                case 'auditoria': return 'Bitácora & Trazabilidad SIAF';
                default: return 'Filtro General Mando C3';
            }
        }

        renderYearOptions() {
            let html = '';
            for (let y = 2018; y <= 2030; y++) {
                const isActive = y === this.viewYear ? 'active' : '';
                html += `<div class="c3-dp-year-item ${isActive}" data-year="${y}">${y}</div>`;
            }
            return html;
        }

        renderDaysGrid() {
            const firstDayOfMonth = new Date(this.viewYear, this.viewMonth, 1);
            const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
            const daysInPrevMonth = new Date(this.viewYear, this.viewMonth, 0).getDate();

            let startDayIndex = firstDayOfMonth.getDay() - 1;
            if (startDayIndex === -1) startDayIndex = 6;

            let html = '';

            // Días mes anterior
            for (let i = startDayIndex - 1; i >= 0; i--) {
                const d = daysInPrevMonth - i;
                html += `<div class="c3-dp-day-cell is-other-month">${d}</div>`;
            }

            // Días mes actual
            for (let day = 1; day <= daysInMonth; day++) {
                const currentDate = new Date(this.viewYear, this.viewMonth, day);
                const time = currentDate.getTime();
                const startTime = this.tempStartDate ? this.stripTime(this.tempStartDate).getTime() : null;
                const endTime = this.tempEndDate ? this.stripTime(this.tempEndDate).getTime() : null;

                let classes = ['c3-dp-day-cell'];
                const isStart = startTime && time === startTime;
                const isEnd = endTime && time === endTime;

                if (isStart) classes.push('range-start');
                if (isEnd) classes.push('range-end');
                if (startTime && endTime && time > startTime && time < endTime) {
                    classes.push('in-range');
                }

                html += `<div class="${classes.join(' ')}" data-date="${this.formatISODate(currentDate)}" tabindex="0">${day}</div>`;
            }

            // Días mes siguiente
            const totalCells = startDayIndex + daysInMonth;
            const remaining = (7 - (totalCells % 7)) % 7;
            for (let day = 1; day <= remaining; day++) {
                html += `<div class="c3-dp-day-cell is-other-month">${day}</div>`;
            }

            return html;
        }

        attachCalendarListeners() {
            // Presets
            this.popover.querySelectorAll('.c3-dp-preset-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const presetKey = e.currentTarget.getAttribute('data-preset');
                    const range = this.calcPresetRange(presetKey);
                    this.tempStartDate = range.start;
                    this.tempEndDate = range.end;
                    this.activePreset = presetKey;
                    this.viewYear = this.tempStartDate.getFullYear();
                    this.viewMonth = this.tempStartDate.getMonth();
                    this.renderCalendar();
                });
            });

            // Navegación Mes Anterior
            this.popover.querySelector('.c3-prev-month')?.addEventListener('click', () => {
                this.viewMonth--;
                if (this.viewMonth < 0) {
                    this.viewMonth = 11;
                    this.viewYear--;
                }
                this.renderCalendar();
            });

            // Navegación Mes Siguiente
            this.popover.querySelector('.c3-next-month')?.addEventListener('click', () => {
                this.viewMonth++;
                if (this.viewMonth > 11) {
                    this.viewMonth = 0;
                    this.viewYear++;
                }
                this.renderCalendar();
            });

            // Selector de Año
            this.popover.querySelector('.c3-dp-year-trigger')?.addEventListener('click', () => {
                this.isYearGridOpen = !this.isYearGridOpen;
                const pop = this.popover.querySelector('.c3-dp-year-grid-popover');
                if (pop) pop.style.display = this.isYearGridOpen ? 'grid' : 'none';
            });

            this.popover.querySelectorAll('.c3-dp-year-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    this.viewYear = parseInt(e.currentTarget.getAttribute('data-year'), 10);
                    this.isYearGridOpen = false;
                    this.renderCalendar();
                });
            });

            // ================================================================
            // INTERACTIVIDAD DUAL: ARRASTRE (DRAG) Y CLIC SIMPLE / DOBLE
            // ================================================================
            const dayCells = this.popover.querySelectorAll('.c3-dp-day-cell:not(.is-other-month)');

            dayCells.forEach(cell => {
                // 1. INICIO DE ARRASTRE O CLIC (Mousedown)
                cell.addEventListener('mousedown', (e) => {
                    if (e.button !== 0) return; // Solo clic izquierdo
                    const dateStr = e.currentTarget.getAttribute('data-date');
                    const selected = this.parseISODate(dateStr);

                    this.isDragging = true;
                    this.dragAnchorDate = selected;
                    this.tempStartDate = selected;
                    this.tempEndDate = selected;
                    this.activePreset = 'custom';
                    this.updateDaysHighlightLive();
                });

                // 2. ARRASTRE ACTIVO (Mouseenter)
                cell.addEventListener('mouseenter', (e) => {
                    if (!this.isDragging || !this.dragAnchorDate) return;
                    const dateStr = e.currentTarget.getAttribute('data-date');
                    const currentHoverDate = this.parseISODate(dateStr);

                    if (currentHoverDate < this.dragAnchorDate) {
                        this.tempStartDate = currentHoverDate;
                        this.tempEndDate = this.dragAnchorDate;
                    } else {
                        this.tempStartDate = this.dragAnchorDate;
                        this.tempEndDate = currentHoverDate;
                    }
                    this.updateDaysHighlightLive();
                });

                // 3. FINALIZAR ARRASTRE (Mouseup sobre la celda)
                cell.addEventListener('mouseup', (e) => {
                    if (this.isDragging) {
                        const dateStr = e.currentTarget.getAttribute('data-date');
                        const endHover = this.parseISODate(dateStr);

                        if (endHover.getTime() === this.dragAnchorDate.getTime()) {
                            // Clic rápido sin arrastrar
                            if (!this.isPickingEnd) {
                                this.tempStartDate = endHover;
                                this.tempEndDate = endHover;
                                this.isPickingEnd = true;
                            } else {
                                if (endHover < this.tempStartDate) {
                                    this.tempEndDate = new Date(this.tempStartDate);
                                    this.tempStartDate = endHover;
                                } else {
                                    this.tempEndDate = endHover;
                                }
                                this.isPickingEnd = false;
                            }
                        } else {
                            // Arrastre efectivo de rango
                            if (endHover < this.dragAnchorDate) {
                                this.tempStartDate = endHover;
                                this.tempEndDate = this.dragAnchorDate;
                            } else {
                                this.tempStartDate = this.dragAnchorDate;
                                this.tempEndDate = endHover;
                            }
                            this.isPickingEnd = false;
                        }

                        this.isDragging = false;
                        this.dragAnchorDate = null;
                        this.updateDaysHighlightLive();
                    }
                });

                // 4. SOPORTE TÁCTIL PARA DISPOSITIVOS MÓVILES (Touch Drag)
                cell.addEventListener('touchstart', (e) => {
                    const dateStr = e.currentTarget.getAttribute('data-date');
                    const selected = this.parseISODate(dateStr);
                    this.isDragging = true;
                    this.dragAnchorDate = selected;
                    this.tempStartDate = selected;
                    this.tempEndDate = selected;
                    this.activePreset = 'custom';
                    this.updateDaysHighlightLive();
                }, { passive: true });
            });

            // Touchmove sobre el contenedor para arrastrar con el dedo
            const grid = this.popover.querySelector('.c3-dp-days-grid');
            if (grid) {
                grid.addEventListener('touchmove', (e) => {
                    if (!this.isDragging || !this.dragAnchorDate) return;
                    const touch = e.touches[0];
                    const elem = document.elementFromPoint(touch.clientX, touch.clientY);
                    if (elem && elem.classList.contains('c3-dp-day-cell') && !elem.classList.contains('is-other-month')) {
                        const dateStr = elem.getAttribute('data-date');
                        if (dateStr) {
                            const cur = this.parseISODate(dateStr);
                            if (cur < this.dragAnchorDate) {
                                this.tempStartDate = cur;
                                this.tempEndDate = this.dragAnchorDate;
                            } else {
                                this.tempStartDate = this.dragAnchorDate;
                                this.tempEndDate = cur;
                            }
                            this.updateDaysHighlightLive();
                        }
                    }
                }, { passive: true });

                grid.addEventListener('touchend', () => {
                    this.isDragging = false;
                    this.dragAnchorDate = null;
                });
            }

            // Cancelar
            this.popover.querySelector('.c3-dp-btn-cancel')?.addEventListener('click', () => {
                this.closePopover();
            });

            // Aplicar
            this.popover.querySelector('.c3-dp-btn-apply')?.addEventListener('click', () => {
                this.applySelection();
            });
        }

        updateDaysHighlightLive() {
            const startTime = this.tempStartDate ? this.stripTime(this.tempStartDate).getTime() : null;
            const endTime = this.tempEndDate ? this.stripTime(this.tempEndDate).getTime() : null;

            this.popover.querySelectorAll('.c3-dp-day-cell:not(.is-other-month)').forEach(cell => {
                const dateStr = cell.getAttribute('data-date');
                if (!dateStr) return;
                const time = this.parseISODate(dateStr).getTime();

                cell.classList.remove('range-start', 'range-end', 'in-range');

                const isStart = startTime && time === startTime;
                const isEnd = endTime && time === endTime;

                if (isStart) cell.classList.add('range-start');
                if (isEnd) cell.classList.add('range-end');
                if (startTime && endTime && time > startTime && time < endTime) {
                    cell.classList.add('in-range');
                }
            });

            const footerText = this.popover.querySelector('.c3-dp-footer-text');
            if (footerText) {
                footerText.textContent = this.formatRange(this.tempStartDate, this.tempEndDate);
            }
        }

        applySelection() {
            this.startDate = new Date(this.tempStartDate);
            this.endDate = new Date(this.tempEndDate);
            this.updateTriggerDisplay();
            this.closePopover();

            const eventData = {
                context: this.context,
                startDate: this.startDate,
                endDate: this.endDate,
                startDateISO: this.formatISODate(this.startDate),
                endDateISO: this.formatISODate(this.endDate),
                preset: this.activePreset,
                label: this.formatRange(this.startDate, this.endDate)
            };

            // 1. Callback específico de la instancia
            if (typeof this.onApplyCallback === 'function') {
                this.onApplyCallback(eventData);
            }

            // 2. Despacho global para suscriptores reactivos
            window.dispatchEvent(new CustomEvent('c3:datepicker:change', { detail: eventData }));
            window.dispatchEvent(new CustomEvent(`c3:datepicker:${this.context}`, { detail: eventData }));
        }

        updateTriggerDisplay() {
            if (this.displayLabel) {
                this.displayLabel.textContent = this.formatRange(this.startDate, this.endDate);
            }
        }

        formatRange(start, end) {
            if (!start || !end) return '';
            const sDay = start.getDate();
            const sMonth = this.monthNamesES[start.getMonth()];
            const sYear = start.getFullYear();

            const eDay = end.getDate();
            const eMonth = this.monthNamesES[end.getMonth()];
            const eYear = end.getFullYear();

            if (sYear === eYear) {
                if (start.getMonth() === end.getMonth()) {
                    return `${sDay} - ${eDay} ${sMonth}, ${sYear}`;
                }
                return `${sDay} ${sMonth} - ${eDay} ${eMonth}, ${sYear}`;
            }
            return `${sDay} ${sMonth} ${sYear} - ${eDay} ${eMonth} ${eYear}`;
        }

        stripTime(date) {
            return new Date(date.getFullYear(), date.getMonth(), date.getDate());
        }

        formatISODate(date) {
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        parseISODate(str) {
            const [y, m, d] = str.split('-').map(Number);
            return new Date(y, m - 1, d);
        }
    }

    // ========================================================================
    // GESTOR DE INSTANCIAS INDEPENDIENTES Y ADAPTACIÓN A CADA MÓDULO DE DATOS
    // ========================================================================
    const C3DatePickerManager = {
        instances: {},

        initAll() {
            // 1. Selector General de Mando (Header)
            const globalWrapper = document.getElementById('c3-datepicker-wrapper');
            if (globalWrapper) {
                this.instances.global = new C3DatePickerInstance({
                    wrapper: globalWrapper,
                    context: 'global',
                    defaultPreset: 'this_week',
                    onApply: (data) => {
                        console.log('[DatePicker Global] Período aplicado:', data.label);
                    }
                });
            }

            // 2. Selector Independiente en Finanzas & Presupuesto
            const finanzasWrapper = document.getElementById('finanzas-datepicker-wrapper');
            if (finanzasWrapper) {
                this.instances.finanzas = new C3DatePickerInstance({
                    wrapper: finanzasWrapper,
                    context: 'finanzas',
                    defaultPreset: 'this_month',
                    onApply: (data) => {
                        this.filterFinanzasData(data);
                    }
                });
            }

            // 3. Selector Independiente en Logística (SIGA OC/OS)
            const logisticaWrapper = document.getElementById('logistica-datepicker-wrapper');
            if (logisticaWrapper) {
                this.instances.logistica = new C3DatePickerInstance({
                    wrapper: logisticaWrapper,
                    context: 'logistica',
                    defaultPreset: 'this_month',
                    onApply: (data) => {
                        this.filterLogisticaData(data);
                    }
                });
            }

            // 4. Selector Independiente en Personal & Locadores (SIGA)
            const locadoresWrapper = document.getElementById('locadores-datepicker-wrapper');
            if (locadoresWrapper) {
                this.instances.locadores = new C3DatePickerInstance({
                    wrapper: locadoresWrapper,
                    context: 'locadores',
                    defaultPreset: 'this_month',
                    onApply: (data) => {
                        this.filterLocadoresData(data);
                    }
                });
            }

            // 5. Selector Independiente en Auditoría & Trazabilidad SIAF
            const auditoriaWrapper = document.getElementById('auditoria-datepicker-wrapper');
            if (auditoriaWrapper) {
                this.instances.auditoria = new C3DatePickerInstance({
                    wrapper: auditoriaWrapper,
                    context: 'auditoria',
                    defaultPreset: 'last_30_days',
                    onApply: (data) => {
                        this.filterAuditoriaData(data);
                    }
                });
            }
        },

        // ADAPTACIÓN A DATA: Módulo Finanzas
        filterFinanzasData(data) {
            console.log('[DatePicker Finanzas] Filtrando presupuesto por rango:', data.startDateISO, 'hasta', data.endDateISO);
            if (typeof window.filterFinanzasByDateRange === 'function') {
                window.filterFinanzasByDateRange(data.startDate, data.endDate);
            }
        },

        // ADAPTACIÓN A DATA: Módulo Logística (SIGA OC/OS)
        filterLogisticaData(data) {
            console.log('[DatePicker Logística] Filtrando órdenes SIGA por rango:', data.startDateISO, 'hasta', data.endDateISO);
            if (window.SigaLogistica && window.SigaLogistica.currentFilter) {
                window.SigaLogistica.currentFilter.fechaDesde = data.startDateISO;
                window.SigaLogistica.currentFilter.fechaHasta = data.endDateISO;
                window.SigaLogistica.currentFilter.page = 1;
                window.SigaLogistica.loadData();
            }
        },

        // ADAPTACIÓN A DATA: Módulo Locadores (SIGA)
        filterLocadoresData(data) {
            console.log('[DatePicker Locadores] Filtrando locadores por rango:', data.startDateISO, 'hasta', data.endDateISO);
            if (window.SigaLocadores && window.SigaLocadores.currentFilter) {
                window.SigaLocadores.currentFilter.fechaDesde = data.startDateISO;
                window.SigaLocadores.currentFilter.fechaHasta = data.endDateISO;
                window.SigaLocadores.currentFilter.page = 1;
                window.SigaLocadores.loadData();
            }
        },

        // ADAPTACIÓN A DATA: Módulo Auditoría
        filterAuditoriaData(data) {
            console.log('[DatePicker Auditoría] Filtrando logs por rango:', data.startDateISO, 'hasta', data.endDateISO);
            if (typeof window.filterAuditByDateRange === 'function') {
                window.filterAuditByDateRange(data.startDate, data.endDate);
            }
        }
    };

    window.C3DatePickerInstance = C3DatePickerInstance;
    window.C3DatePickerManager = C3DatePickerManager;

    document.addEventListener('DOMContentLoaded', () => {
        C3DatePickerManager.initAll();
    });
})();
