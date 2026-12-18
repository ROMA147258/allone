/**
 * Única fuente de datos del Dashboard: las pestañas de Google Sheets.
 * Lo leído vive solo en memoria; no se escribe ni se lee ningún archivo de datos.
 */
const config = require('../config/env');

const REFRESCAR_MS = 10 * 60 * 1000;   // más viejo que esto: se actualiza sin hacer esperar
const ESPERAR_MS = 60 * 60 * 1000;     // más viejo que esto: se espera la lectura nueva
const REINTENTO_MS = 30 * 1000;        // tras un fallo no se insiste antes de este tiempo
const A_LA_VEZ = 4;

const suma = (l) => Math.round(l.reduce((t, o) => t + (o.totalSoles || 0), 0) * 100) / 100;

// num: columnas numéricas (el resto es texto, aunque Sheets lo convierta) · nulos: columnas donde vacío significa "sin dato"
const COMPRAS = { num: ['nroOrden', 'totalSoles'], nulos: [], recientePrimero: true };
const TABLAS = {
    osce: { partes: { '': { hoja: /^Completo_OSCE$/, num: ['id', 'anio', 'valorEstimado', 'montoAdjudicado'], nulos: ['ganadorRuc', 'montoAdjudicado'] } } },
    tesoreria: { partes: { '': { hoja: /^Completo_Tesoreria$/, num: ['id', 'anio', 'cantidad', 'tarifaUnit', 'montoTotal'], nulos: ['nroOperacion'] } } },
    patrimonio: { partes: { '': { hoja: /^Completo_Patrimonio$/, num: ['id', 'valorInicial'], nulos: [] } } },
    presupuesto: { partes: { '': { hoja: /^Completo_Presupuesto_/, num: ['id', 'anio', 'nroOrden', 'cantAnual', 'precioUnit', 'totalValor'], nulos: ['nroOrden'] } } },
    logistica: {
        partes: { ordenesCompra: { hoja: /^Completo_Ordenes_Compra_/, ...COMPRAS }, ordenesServicio: { hoja: /^Completo_Ordenes_Servicio_/, ...COMPRAS } },
        completar: (d) => {
            const montoTotalOC = suma(d.ordenesCompra);
            const montoTotalOS = suma(d.ordenesServicio);
            return {
                ...d, totalOC: d.ordenesCompra.length, totalOS: d.ordenesServicio.length, montoTotalOC, montoTotalOS,
                montoGlobal: Math.round((montoTotalOC + montoTotalOS) * 100) / 100
            };
        }
    },
    siaf: {
        partes: {
            expedienteInfo: { hoja: /^Completo_SIAF_Expediente$/, num: [], nulos: [] },
            devengados: { hoja: /^Completo_SIAF_Devengados$/, num: [], nulos: [], original: true },
            cicloGasto: { hoja: /^Completo_SIAF_Ciclo_Gasto$/, num: [], nulos: [] }
        },
        completar: (d) => ({ ...d, expedienteInfo: JSON.parse(d.expedienteInfo[0].json), devengados: d.devengados.map(Object.values) })
    },
    proveedores: {
        partes: { '': { hoja: /^Completo_Proveedores$/, num: ['id', 'totalOrdenes', 'montoTotal', 'ultimoAno'], nulos: ['sancion.nroResolucion', 'sancion.tribunal'] } },
        completar: (filas) => filas.map((f) => {
            const p = { sancionOsce: {} };
            for (const [c, v] of Object.entries(f)) {
                if (c.startsWith('sancion.')) p.sancionOsce[c.slice(8)] = v; else p[c] = v;
            }
            p.sancionOsce.tieneSancion = /^true$/i.test(p.sancionOsce.tieneSancion);
            p.montoAdjudicado = p.montoTotal;
            p.ultimoAnio = p.ultimoAno;
            return p;
        })
    },
    // Detalle de pagos por persona (clave: RUC). Los datos básicos salen de la pestaña de personal.
    pagos: {
        partes: {
            personas: { hoja: /^Completo_Pagos_Persona$/, num: ['anoReciente', 'totalHistorico', 'montoAnioReciente', 'intervaloMeses', 'variacionPorcentaje'], nulos: [] },
            resumen: { hoja: /^Completo_Pagos_Resumen$/, num: ['anio', 'totalSoles', 'cantOrdenes', 'variacionPorcentaje'], nulos: [] },
            pagos: { hoja: /^Completo_Pagos_\d{4}$/, num: ['mesNum', 'ano', 'monto', 'intervaloDias', 'intervaloMeses'], nulos: [] }
        },
        completar: ({ personas, resumen, pagos }) => {
            const porRuc = new Map(personas.map(({ ruc, ...p }) => [ruc, { ...p, historialPorAnio: {} }]));
            for (const { ruc, anio, ...r } of resumen) {
                if (porRuc.has(ruc)) porRuc.get(ruc).historialPorAnio[anio] = { ...r, pagos: [] };
            }
            for (const { ruc, ...p } of pagos) porRuc.get(ruc)?.historialPorAnio[p.ano]?.pagos.push(p);
            return porRuc;
        }
    }
};

const guardado = new Map();   // nombre -> { datos, filas, traido }
const enCurso = new Map();    // nombre -> promesa
const fallos = new Map();     // nombre -> { mensaje, cuando }

// --- Consulta a Google (como máximo A_LA_VEZ al mismo tiempo) ---
let activas = 0;
const espera = [];
async function pedir(hoja = '') {
    if (!config.googleAppScriptUrl || !config.googleHojaClave) throw new Error('faltan GOOGLE_APP_SCRIPT_URL o GOOGLE_HOJA_CLAVE en el archivo .env');
    if (activas >= A_LA_VEZ) await new Promise((r) => espera.push(r)); else activas++;
    try {
        const q = new URLSearchParams({ action: 'completo', api_key: config.googleHojaClave, hoja });
        const res = await fetch(`${config.googleAppScriptUrl}?${q}`, { signal: AbortSignal.timeout(120000) });
        const texto = await res.text();
        let json;
        try { json = JSON.parse(texto); } catch { throw new Error(`Google respondió ${res.status} sin datos`); }
        if (!json.success) {
            throw new Error(/no reconocida/i.test(json.message || '')
                ? 'falta publicar en Google el archivo PEGAR_EN_GOOGLE.gs'
                : (json.message || 'Google rechazó la consulta'));
        }
        return json;
    } finally {
        const siguiente = espera.shift();
        if (siguiente) siguiente(); else activas--;
    }
}

let lista = null;
function pestanas() {
    if (!lista) {
        const p = pedir().then((r) => r.hojas);
        lista = p;
        const soltar = () => { if (lista === p) lista = null; };
        p.then(() => setTimeout(soltar, 60000).unref(), soltar);
    }
    return lista;
}

function convertir({ columnas, filas }, { num, nulos, original }) {
    return filas.map((fila) => Object.fromEntries(columnas.map((c, i) => {
        const v = fila[i];
        if (v === '' && nulos.includes(c)) return [c, null];
        if (original) return [c, v];
        if (num.includes(c)) return [c, Number(v) || 0];
        return [c, String(v)];
    })));
}

async function traer(nombre) {
    const { partes, completar } = TABLAS[nombre];
    const hojas = await pestanas();
    let datos = {};
    let filas = 0;
    await Promise.all(Object.entries(partes).map(async ([parte, regla]) => {
        const propias = hojas.filter((h) => regla.hoja.test(h)).sort();
        if (!propias.length) throw new Error(`en la hoja falta la pestaña ${regla.hoja.source.replace(/[\^$]/g, '')}`);
        if (regla.recientePrimero) propias.reverse();
        datos[parte] = (await Promise.all(propias.map(async (h) => convertir(await pedir(h), regla)))).flat();
        filas += datos[parte].length;
    }));
    if ('' in datos) datos = datos[''];
    const antes = guardado.get(nombre)?.filas || 0;
    if (!filas || filas < antes / 2) throw new Error(`la hoja trae ${filas} filas y antes traía ${antes}`);
    guardado.set(nombre, { datos: completar ? completar(datos) : datos, filas, traido: Date.now() });
    return filas;
}

/** Lee de Google una tabla. Si falla, se conserva en memoria lo último que se leyó de la hoja. */
function cargar(nombre) {
    if (!enCurso.has(nombre)) {
        enCurso.set(nombre, traer(nombre)
            .then((filas) => { fallos.delete(nombre); console.log(`[Hoja] ${nombre}: ${filas} filas`); return filas; })
            .catch((e) => {
                fallos.set(nombre, { mensaje: e.message, cuando: Date.now() });
                console.warn(`[Hoja] ${nombre}: ${e.message}`);
                throw e;
            })
            .finally(() => enCurso.delete(nombre)));
    }
    return enCurso.get(nombre);
}

/** Deja lista una tabla para usarla; si no se pudo leer de Google nunca, lanza un error claro. */
async function asegurar(nombre) {
    const g = guardado.get(nombre);
    const f = fallos.get(nombre);
    const reciente = f && Date.now() - f.cuando < REINTENTO_MS;
    if (!g) {
        if (reciente && !enCurso.has(nombre)) throw noDisponible(nombre);
        try { await cargar(nombre); } catch { throw noDisponible(nombre); }
        return;
    }
    const edad = Date.now() - g.traido;
    if (edad < REFRESCAR_MS || reciente) return;
    const nueva = cargar(nombre).catch(() => {});
    if (edad > ESPERAR_MS) await nueva;
}

function noDisponible(nombre) {
    return new Error(`No se pudo leer ${nombre} de Google Sheets: ${fallos.get(nombre)?.mensaje || 'todavía no se ha cargado'}.`);
}

/** Copia superficial: los servicios ordenan las listas sin alterar lo guardado. */
function leer(nombre) {
    const g = guardado.get(nombre);
    if (!g) throw noDisponible(nombre);
    const { datos } = g;
    if (Array.isArray(datos)) return [...datos];
    if (datos instanceof Map) return datos;
    return Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v]));
}

const poner = (nombre, datos) => guardado.set(nombre, { datos, filas: datos.length, traido: Date.now() });
const tiene = (nombre) => guardado.has(nombre);
const sincronizar = () => Promise.allSettled(Object.keys(TABLAS).map(cargar))
    .then((r) => Object.fromEntries(Object.keys(TABLAS).map((n, i) => [n, r[i].status === 'fulfilled' ? r[i].value : r[i].reason.message])));

/** Al encender: adelanta la primera lectura para que las pantallas abran rápido. */
function iniciar() {
    sincronizar();
    require('./dataService').getPersonal().catch((e) => console.warn(`[Hoja] personal: ${e.message}`));
}

module.exports = { iniciar, sincronizar, cargar, asegurar, leer, poner, tiene };
