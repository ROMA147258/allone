// modules/sync/sync.controller.js
const { syncAll } = require('../../../sync_live_sheets');

function handleSyncSheets(req, res) {
  syncAll().then(result => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      ok: true,
      mensaje: 'Sincronización en vivo completada exitosamente',
      count: result?.solicitudes ? result.solicitudes.length : 0,
      data: result?.solicitudes || [],
      resumen: {
        solicitudes: result?.solicitudes?.length || 0,
        telemetria: result?.telemetria?.length || 0,
        encuestas: result?.encuestas?.length || 0
      },
      result
    }));
  }).catch(err => {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: err.message }));
  });
}

module.exports = { handleSyncSheets };
