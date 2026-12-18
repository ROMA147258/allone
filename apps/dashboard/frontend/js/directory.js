window.filtroAreasActivas = null;

window.aplicarFiltrosDirectorio = function() {
    const searchInput = document.getElementById('search-input');
    const filterSede = document.getElementById('filter-sede-dir');
    const filterArea = document.getElementById('filter-area-dir');
    const filterTipo = document.getElementById('filter-tipo-dir');
    const filterAnio = document.getElementById('filter-anio-dir');

    const searchText = (searchInput ? searchInput.value : '').toLowerCase().trim();
    const sedeText = (filterSede ? filterSede.value : '').toLowerCase().trim();
    const areaText = (filterArea ? filterArea.value : '').toLowerCase().trim();
    const tipoText = (filterTipo ? filterTipo.value : '').toLowerCase().trim();
    const anioText = (filterAnio ? filterAnio.value : '').toLowerCase().trim();

    // Si el usuario cambia manualmente el select de área, desactiva el filtro múltiple de voz
    if (areaText !== '') {
        window.filtroAreasActivas = null;
    }

    const multiAreas = (window.filtroAreasActivas && Array.isArray(window.filtroAreasActivas) && window.filtroAreasActivas.length > 0)
        ? window.filtroAreasActivas.map(a => a.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim())
        : null;

    // Asegurar y proteger la nómina maestra completa
    if (!window.masterDataPersonal || window.masterDataPersonal.length === 0) {
        if (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0) {
            window.masterDataPersonal = [...window.dataGlobalPersonal];
        } else if (window.personas && window.personas.length > 0) {
            window.masterDataPersonal = [...window.personas];
        }
    }
    const masterList = window.masterDataPersonal || window.dataGlobalPersonal || window.personas || [];

    const rows = document.querySelectorAll('#tabla-body tr');
    let visibleIndex = 0;

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (row.cells.length < 6) continue; // Saltamos fila de carga
        
        const text = row.innerText.toLowerCase();
        const sede = row.cells[1].innerText.toLowerCase();
        const areaRaw = row.cells[2].innerText;
        const areaNorm = areaRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        const cargo = row.cells[5] ? row.cells[5].innerText.toLowerCase() : '';

        const matchSearch = searchText === '' || text.includes(searchText);
        const matchSede = sedeText === '' || sede.includes(sedeText);
        const matchTipo = tipoText === '' || cargo.includes(tipoText) || text.includes(tipoText);
        const matchAnio = anioText === '' || text.includes(anioText);

        let matchArea = true;
        if (multiAreas) {
            matchArea = multiAreas.some(ma => areaNorm.includes(ma) || ma.includes(areaNorm));
        } else if (areaText !== '') {
            matchArea = areaNorm === areaText || areaNorm.includes(areaText);
        }

        if (matchSearch && matchSede && matchArea && matchTipo && matchAnio) {
            row.style.display = '';
            visibleIndex++;
        } else {
            row.style.display = 'none';
        }
    }

    // Calcular nómina filtrada para que las gráficas y KPIs se adapten dinámicamente
    const dataFiltrada = masterList.filter(p => {
        const dni = (p['DNI'] || '').toString().toLowerCase();
        const nombres = (p['NOMBRES Y APELLIDOS'] || p['NOMBRES'] || '').toString().toLowerCase();
        const sede = (p['SEDE'] || p['Sede'] || p['SEDE MUNICIPAL'] || '').toString().toLowerCase();
        const areaRaw = (p['AREA'] || p['ÁREA'] || p['ÁREA / CENTRO DE COSTO'] || p['Area'] || '').toString();
        const areaNorm = areaRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        const cargo = (p['CARGO'] || p['Cargo'] || p['CARGO / FUNCIÓN'] || '').toString().toLowerCase();
        const condicion = (p['CONDICIÓN'] || p['CONDICION'] || p['MODALIDAD'] || p['REGIMEN'] || p['RÉGIMEN'] || '').toString().toLowerCase();
        const anio = (p['AÑO'] || p['ANIO'] || p['FECHA'] || '').toString().toLowerCase();
        const fullText = `${dni} ${nombres} ${sede} ${areaRaw.toLowerCase()} ${cargo} ${condicion} ${anio}`;

        const matchSearch = searchText === '' || fullText.includes(searchText);
        const matchSede = sedeText === '' || sede.includes(sedeText);
        const matchTipo = tipoText === '' || cargo.includes(tipoText) || condicion.includes(tipoText) || fullText.includes(tipoText);
        const matchAnio = anioText === '' || anio.includes(anioText) || fullText.includes(anioText);

        let matchArea = true;
        if (multiAreas) {
            matchArea = multiAreas.some(ma => areaNorm.includes(ma) || ma.includes(areaNorm));
        } else if (areaText !== '') {
            matchArea = areaNorm === areaText || areaNorm.includes(areaText);
        }

        return matchSearch && matchSede && matchArea && matchTipo && matchAnio;
    });

    // Actualizar telemetría lateral en tiempo real
    const sidePersonal = document.getElementById('sidebar-telemetry-personal');
    if (sidePersonal) sidePersonal.textContent = `${dataFiltrada.length} Activos`;

    // Adaptar dinámicamente todas las gráficas del dashboard al filtro activo
    if (window._debounceFilterChartTimeout) clearTimeout(window._debounceFilterChartTimeout);
    window._debounceFilterChartTimeout = setTimeout(() => {
        if (window.renderizarDashboard) {
            window.renderizarDashboard(dataFiltrada);
        }
    }, 45);
};


document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        const debouncedFiltroDirectorio = typeof window.debounce === 'function'
            ? window.debounce(window.aplicarFiltrosDirectorio, 220)
            : window.aplicarFiltrosDirectorio;
        searchInput.addEventListener('input', debouncedFiltroDirectorio);
    }
    
    document.getElementById('filter-sede-dir')?.addEventListener('change', window.aplicarFiltrosDirectorio);
    document.getElementById('filter-area-dir')?.addEventListener('change', window.aplicarFiltrosDirectorio);
    document.getElementById('filter-tipo-dir')?.addEventListener('change', window.aplicarFiltrosDirectorio);
    document.getElementById('filter-anio-dir')?.addEventListener('change', window.aplicarFiltrosDirectorio);

    // --- EXPORTAR A CSV ---
    const btnExportCsv = document.getElementById('btn-export-csv');
    if(btnExportCsv) {
        btnExportCsv.addEventListener('click', () => {
            const rows = document.querySelectorAll('#tabla-personal-gs tr');
            let csv = [];
            rows.forEach(row => {
                if(row.style.display !== 'none') {
                    let cols = row.querySelectorAll('td, th');
                    let rowArray = [];
                    cols.forEach(col => rowArray.push('"' + col.innerText.replace(/"/g, '""') + '"'));
                    csv.push(rowArray.join(';'));
                }
            });
            const csvFile = new Blob(['\uFEFF' + csv.join('\n')], {type: 'text/csv;charset=utf-8;'});
            const downloadLink = document.createElement('a');
            downloadLink.download = 'Directorio_Personal.csv';
            downloadLink.href = window.URL.createObjectURL(csvFile);
            downloadLink.click();
        });
    }
});
