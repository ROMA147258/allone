/**
 * ============================================================================
 * WEB WORKER: EXPORTACIÓN DE DATOS PESADOS (Zero UI Freeze - Control 6 del Blueprint)
 * Generación asíncrona de archivos CSV/Excel con transferencia O(1) ArrayBuffer.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

self.onmessage = function(e) {
    const { action, data, filename } = e.data;

    if (action === 'export_csv') {
        try {
            if (!Array.isArray(data) || data.length === 0) {
                self.postMessage({ ok: false, error: 'No hay datos para exportar.' });
                return;
            }

            // Encabezados oficiales
            const headers = [
                'ID Solicitud',
                'Fecha Registro',
                'Subgerencia Responsable',
                'Servicio Requerido',
                'Nombre del Vecino',
                'Teléfono / Contacto',
                'Dirección Exacta',
                'Estado Operativo',
                'Detalle / Observaciones',
                'Evidencia Foto URL'
            ];

            let csvContent = '\uFEFF'; // UTF-8 BOM para apertura nativa en Microsoft Excel
            csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(',') + '\r\n';

            for (let i = 0; i < data.length; i++) {
                const s = data[i];
                const row = [
                    s.id || '',
                    s.fecha || '',
                    s.subgerencia || '',
                    s.tipo_servicio || '',
                    s.nombre || '',
                    s.contacto || '',
                    s.direccion || '',
                    s.estado || '',
                    s.detalle || '',
                    s.foto || ''
                ];
                csvContent += row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',') + '\r\n';
            }

            // Convertir a ArrayBuffer para transferencia O(1) de memoria sin copias pesadas
            const encoder = new TextEncoder();
            const uint8Array = encoder.encode(csvContent);
            const arrayBuffer = uint8Array.buffer;

            self.postMessage(
                { ok: true, buffer: arrayBuffer, filename: filename || 'Reporte_Ambiental_GDA.csv', count: data.length },
                [arrayBuffer] // Transferable object O(1)
            );
        } catch (err) {
            self.postMessage({ ok: false, error: err.message });
        }
    }
};
