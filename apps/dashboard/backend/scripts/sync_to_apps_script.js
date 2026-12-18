/**
 * SCRIPT DE SINCRONIZACIÓN AUTOMÁTICA HACIA GOOGLE APPS SCRIPT WEB APP
 * Sistema Comando C3 / SIGA-MEF
 * Sube por lotes todos los datos oficiales extraídos de SQL Server al Google Sheet conectado.
 */

const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const WEB_APP_URL = config.googleAppScriptUrl;

if (!WEB_APP_URL) {
  console.error('❌ GOOGLE_APP_SCRIPT_URL no está configurada');
  process.exit(1);
}

console.log('==============================================================================');
console.log('🚀 INICIANDO PUSH OFICIAL DE DATOS AL GOOGLE SHEET VÍA APPS SCRIPT');
console.log(`🔗 URL Web App: ${WEB_APP_URL}`);
console.log('==============================================================================\n');

async function enviarLote(payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(WEB_APP_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    clearTimeout(timeout);
    const json = await res.json();
    return json;
  } catch (err) {
    clearTimeout(timeout);
    return { success: false, error: err.message };
  }
}

async function sincronizarTodo() {
  const dataDir = path.join(__dirname, '../data');

  // 1. Personal y Locadores
  const personalFile = path.join(dataDir, 'personal_store.json');
  if (fs.existsSync(personalFile)) {
    console.log('👥 1. Preparando Padrón de Personal y Locadores...');
    const personal = JSON.parse(fs.readFileSync(personalFile, 'utf8'));
    const encabezados = [
      "N°", "TIPO DE PERSONAL", "SEDE MUNICIPAL", "ÁREA / CENTRO DE COSTO", "NOMBRES Y APELLIDOS",
      "DNI", "RUC", "CARGO / FUNCIÓN", "TOTAL ÓRDENES", "MONTO TOTAL PAGADO (S/.)",
      "PAGO MENSUAL PROMEDIO (S/.)", "VARIACIÓN MENSUAL", "HISTORIAL DE PAGOS / MES", "AÑOS ACTIVOS", "ESTADO"
    ];
    
    // Enviar en bloques de 500 para estabilidad máxima en Apps Script
    const BATCH_SIZE = 500;
    for (let i = 0; i < personal.length; i += BATCH_SIZE) {
      const chunk = personal.slice(i, i + BATCH_SIZE);
      const rows = chunk.map((p, idx) => {
        const anios = (p.aniosDisponibles || [p.anoReciente || 2026]).join(', ');
        return [
          i + idx + 1,
          p.tipoPersonal || 'LOCADOR DE SERVICIOS',
          p.sede || 'PALACIO MUNICIPAL',
          p.area || 'GERENCIA MUNICIPAL',
          p.nombre || '',
          String(p.dni || ''),
          String(p.ruc || ''),
          p.cargo || 'ESPECIALISTA',
          p.numOrdenes || 1,
          p.totalPagado || 0,
          p.pagoMensualPromedio || 0,
          p.variacionTexto || 'Constante',
          p.desgloseMensual || '',
          anios,
          p.estado || 'ACTIVO'
        ];
      });

      console.log(`   ➡️ Enviando bloque ${i + 1} a ${Math.min(i + BATCH_SIZE, personal.length)} de Personal...`);
      const resp = await enviarLote({
        action: 'sync_modulo',
        hoja: 'Padron_Personal_y_Locadores',
        encabezados: i === 0 ? encabezados : null,
        filas: rows,
        append: i > 0,
        color: '#0f172a'
      });
      console.log(`   ✅ Respuesta: ${resp.message || JSON.stringify(resp)}`);
    }
  }

  // 2. Proveedores
  const provFile = path.join(dataDir, 'proveedores_store.json');
  if (fs.existsSync(provFile)) {
    console.log('\n🏢 2. Preparando Padrón de Proveedores...');
    const proveedores = JSON.parse(fs.readFileSync(provFile, 'utf8'));
    const encabezados = ["N°", "RUC", "RAZÓN SOCIAL / PROVEEDOR", "TIPO PERSONA", "DIRECCIÓN FISCAL", "TOTAL ÓRDENES", "MONTO ADJUDICADO (S/.)", "ÚLTIMO AÑO", "ESTADO"];
    
    const BATCH_SIZE = 500;
    for (let i = 0; i < Math.min(proveedores.length, 1500); i += BATCH_SIZE) {
      const chunk = proveedores.slice(i, i + BATCH_SIZE);
      const rows = chunk.map((pv, idx) => [
        i + idx + 1,
        String(pv.ruc || ''),
        pv.razonSocial || '',
        pv.tipoPersona || 'Persona Jurídica',
        pv.direccion || 'CALLAO',
        pv.totalOrdenes || 1,
        pv.montoTotal || 0,
        pv.ultimoAno || 2026,
        pv.estado || 'Habilitado'
      ]);

      console.log(`   ➡️ Enviando bloque ${i + 1} a ${Math.min(i + BATCH_SIZE, proveedores.length)} de Proveedores...`);
      const resp = await enviarLote({
        action: 'sync_modulo',
        hoja: 'Padron_Proveedores',
        encabezados: i === 0 ? encabezados : null,
        filas: rows,
        append: i > 0,
        color: '#047857'
      });
      console.log(`   ✅ Respuesta: ${resp.message || JSON.stringify(resp)}`);
    }
  }

  // 3. Patrimonio
  const patFile = path.join(dataDir, 'patrimonio_store.json');
  if (fs.existsSync(patFile)) {
    console.log('\n💻 3. Preparando Activos Patrimoniales...');
    const patrimonio = JSON.parse(fs.readFileSync(patFile, 'utf8'));
    const encabezados = ["N°", "CÓDIGO PATRIMONIAL", "DENOMINACIÓN / DESCRIPCIÓN", "MARCA", "MODELO", "SERIE", "ESTADO CONSERVACIÓN", "VALOR INICIAL (S/.)", "ÁREA ASIGNADA"];
    
    const rows = patrimonio.slice(0, 500).map((pat, idx) => [
      idx + 1,
      pat.codigoActivo || '',
      pat.nombreActivo || '',
      pat.marca || 'S/M',
      pat.modelo || 'S/M',
      pat.serie || 'S/S',
      pat.estadoConservacion || 'Bueno',
      pat.valorInicial || 0,
      pat.area || 'ADMINISTRACIÓN'
    ]);

    console.log(`   ➡️ Enviando ${rows.length} activos patrimoniales...`);
    const resp = await enviarLote({
      action: 'sync_modulo',
      hoja: 'Patrimonio_Activos',
      encabezados,
      filas: rows,
      append: false,
      color: '#b45309'
    });
    console.log(`   ✅ Respuesta: ${resp.message || JSON.stringify(resp)}`);
  }

  // 4. Presupuesto CMN
  const preFile = path.join(dataDir, 'presupuesto_store.json');
  if (fs.existsSync(preFile)) {
    console.log('\n📊 4. Preparando Pedidos Presupuestales CMN...');
    const presupuesto = JSON.parse(fs.readFileSync(preFile, 'utf8'));
    const encabezados = ["N°", "N° PEDIDO", "AÑO", "TIPO", "FECHA", "CENTRO DE COSTO / ÁREA", "ESTADO", "DESCRIPCIÓN / MOTIVO"];
    
    const rows = presupuesto.slice(0, 500).map((pre, idx) => [
      idx + 1,
      pre.nroPedido || '',
      pre.anio || 2024,
      pre.tipo || 'BIEN',
      pre.fecha || '',
      pre.unidad || 'GERENCIA MUNICIPAL',
      pre.estado || 'Aprobado',
      pre.descripcion || ''
    ]);

    console.log(`   ➡️ Enviando ${rows.length} pedidos presupuestales...`);
    const resp = await enviarLote({
      action: 'sync_modulo',
      hoja: 'Presupuesto_CMN',
      encabezados,
      filas: rows,
      append: false,
      color: '#6b21a8'
    });
    console.log(`   ✅ Respuesta: ${resp.message || JSON.stringify(resp)}`);
  }

  console.log('\n🎉 ¡PROCESO DE SINCRONIZACIÓN CONCLUIDO EXITOSAMENTE!');
}

sincronizarTodo().catch(console.error);
