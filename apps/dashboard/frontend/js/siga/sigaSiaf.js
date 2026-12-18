/**
 * ==============================================================================
 * MÓDULO 6: TRAZABILIDAD & FASES DE GASTO SIGA ↔ SIAF-SP
 * ==============================================================================
 */

const SigaSiaf = {
    initialized: false,

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        await this.loadData();
    },

    async loadData() {
        const container = document.getElementById('siga-siaf-content');
        if (!container) return;

        container.innerHTML = `<div class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Consultando trazabilidad presupuestal y financiera...</div>`;

        const res = await window.SigaApi.getSiafTrazabilidad();
        if (!res || !res.success) {
            container.innerHTML = `<div class="siga-empty">No se pudo cargar la información de integración SIAF.</div>`;
            return;
        }

        const exp = res.expedienteInfo || {};
        const ciclo = res.cicloGasto || [];

        container.innerHTML = `
            <div class="siga-charts-row" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-bottom: 20px;">
                <div class="siga-card" style="padding: 16px;">
                    <div class="siga-card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <h3 style="font-size: 14px; font-weight: 700; margin: 0; color: var(--text-primary);"><i class="fa-solid fa-chart-column text-blue"></i> Fases del Ciclo Presupuestal (S/.)</h3>
                    </div>
                    <div style="height: 240px; position: relative;"><canvas id="chart-siaf-fases"></canvas></div>
                </div>
                <div class="siga-card" style="padding: 16px;">
                    <div class="siga-card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <h3 style="font-size: 14px; font-weight: 700; margin: 0; color: var(--text-primary);"><i class="fa-solid fa-gauge-high text-blue"></i> Tasa de Eficacia (Devengado vs Certificado)</h3>
                    </div>
                    <div style="height: 240px; position: relative;"><canvas id="chart-siaf-ratio"></canvas></div>
                </div>
            </div>

            <div class="siga-siaf-grid">
                <!-- Fases del Gasto Público -->
                <div class="siga-card">
                    <div class="siga-card-header">
                        <h3><i class="fa-solid fa-route"></i> Flujo del Ciclo del Gasto Público</h3>
                    </div>
                    <div class="siga-pipeline">
                        ${ciclo.map((f, i) => `
                            <div class="pipeline-step ${f.estado === 'Aprobado' ? 'step-done' : (f.estado === 'En Trámite' ? 'step-active' : 'step-pending')}">
                                <div class="step-circle"><i class="fa-solid ${f.estado === 'Aprobado' ? 'fa-check' : (f.estado === 'En Trámite' ? 'fa-hourglass-half' : 'fa-clock')}"></i></div>
                                <div class="step-label">${f.fase}</div>
                                <div class="step-status">${f.estado}</div>
                            </div>
                            ${i < ciclo.length - 1 ? '<div class="pipeline-line"></div>' : ''}
                        `).join('')}
                    </div>
                </div>

                <!-- Detalle de Expediente Vinculado -->
                <div class="siga-card">
                    <div class="siga-card-header">
                        <h3><i class="fa-solid fa-file-shield"></i> Expediente Financiero Reciente</h3>
                    </div>
                    <div class="siga-exp-detail">
                        <div class="exp-row"><span>Año Fiscal:</span> <strong>${exp.anio || 2026}</strong></div>
                        <div class="exp-row"><span>Expediente N°:</span> <strong style="color: var(--accent-blue); font-size: 16px;">#${exp.expediente || 3437}</strong></div>
                        <div class="exp-row"><span>Documento Fuente:</span> <strong>${exp.serie || 'FQQ1'}-${exp.numDoc || '000062'}</strong></div>
                        <div class="exp-row"><span>Fecha Documento:</span> <strong>${exp.fechaDoc || '2026-10-01'}</strong></div>
                        <div class="exp-row"><span>Glosa / Concepto:</span> <p style="margin: 4px 0; color: var(--text-secondary);">${exp.notas || 'Adquisición de materiales para espacios públicos'}</p></div>
                    </div>
                </div>
            </div>
        `;

        if (window.SigaCharts) {
            window.SigaCharts.renderSiaf(res);
        }
    }
};

window.SigaSiaf = SigaSiaf;
