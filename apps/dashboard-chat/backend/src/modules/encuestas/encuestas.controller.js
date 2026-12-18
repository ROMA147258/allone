// modules/encuestas/encuestas.controller.js
const fs = require('fs');
const { ENCUESTAS_FILE } = require('../../core/config/env');

function handleEncuestas(req, res) {
  if (req.method === 'GET') {
    if (fs.existsSync(ENCUESTAS_FILE)) {
      const data = fs.readFileSync(ENCUESTAS_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify([]));
    }
    return;
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        let list = [];
        if (fs.existsSync(ENCUESTAS_FILE)) {
          list = JSON.parse(fs.readFileSync(ENCUESTAS_FILE, 'utf8'));
        }
        list.push({ ...payload, timestamp: new Date().toISOString() });
        fs.writeFileSync(ENCUESTAS_FILE, JSON.stringify(list, null, 2), 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, total: list.length }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'JSON malformado' }));
      }
    });
    return;
  }

  res.writeHead(405, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Método no permitido' }));
}

module.exports = { handleEncuestas };
