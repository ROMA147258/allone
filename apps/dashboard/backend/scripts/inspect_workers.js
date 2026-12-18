const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const Psr = require('../services/siga/core/sigaPsrReader');

console.log('================================================================');
console.log('1. TRABAJADORES INSTITUCIONALES EN SIGA PATRIMONIO POR ÁREA');
console.log('================================================================');

const wb = xlsx.readFile('E:/Nueva carpeta (2)/siga_mef/patrimonio 2019');
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

const personalPatrimonio = {};
let currentCC = 'Sin Centro de Costo';

for (const r of rows) {
    const line = (r || []).join(' ').trim();
    if (line.includes('Centro de Costo :')) {
        const m = line.match(/Centro de Costo\s*:\s*([^,\n]+)/i);
        if (m) currentCC = m[1].trim();
    }
    if (line.includes('Personal :')) {
        const m = line.match(/Personal\s*:\s*([^,\n]+)/i);
        if (m) {
            const persona = m[1].replace(/\s+\d{2}\.\d{2}.*$/, '').trim();
            if (!personalPatrimonio[currentCC]) personalPatrimonio[currentCC] = new Set();
            personalPatrimonio[currentCC].add(persona);
        }
    }
}

for (const [cc, setP] of Object.entries(personalPatrimonio)) {
    console.log(`\nÁREA / GERENCIA: ${cc} (${setP.size} servidores con bienes a su cargo)`);
    const arr = Array.from(setP);
    for (let i = 0; i < Math.min(8, arr.length); i++) {
        console.log(`   • ${arr[i]}`);
    }
}

console.log('\n================================================================');
console.log('2. TRABAJADORES / LOCADORES ACTIVOS EN NÓMINA SIGA POR ÁREA');
console.log('================================================================');

const locResult = Psr.parse('E:/Nueva carpeta (2)/siga_mef/LOCADORES', { maxRows: 5000 });
const locPorArea = {};

for (const l of locResult.data) {
    const area = (l.NOMBRE_DEPEND || 'Gerencia Municipal').trim();
    const persona = (l.NOMBRE_PROV || '').trim();
    const ruc = l.NRO_RUC || '';
    const monto = l.VALOR || 0;

    if (!locPorArea[area]) locPorArea[area] = [];
    if (!locPorArea[area].some(x => x.persona === persona)) {
        locPorArea[area].push({ persona, ruc, monto });
    }
}

for (const [area, lista] of Object.entries(locPorArea)) {
    console.log(`\nÁREA: ${area} (${lista.length} locadores/trabajadores)`);
    for (let i = 0; i < Math.min(6, lista.length); i++) {
        console.log(`   • ${lista[i].persona} (RUC/DNI: ${lista[i].ruc}) - S/. ${lista[i].monto}`);
    }
}
