// modules/solicitudes/solicitudes.controller.js
const repo = require('./solicitudes.repository');
const ValidationDomainService = require('../../domain/ValidationDomainService');

function handleGet(req, res) {
  const data = repo.getAll();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function handlePost(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 10 * 1024 * 1024) req.destroy();
  });
  req.on('end', () => {
    try {
      const payload = JSON.parse(body);
      let solicitudes = repo.getAll();

      // Acción de actualizar estado
      if (payload.action === 'update_status') {
        const item = solicitudes.find(s => s.id === payload.id);
        if (item) {
          item.estado = ValidationDomainService.normalizeStatus(payload.estado);
          repo.saveAll(solicitudes);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, message: 'Estado actualizado' }));
          return;
        }
      }

      // Agregar nueva solicitud
      if (payload.nombre && payload.tipo_servicio) {
        const nuevoId = payload.id || (solicitudes.length > 0 ? Math.max(...solicitudes.map(s => s.id)) + 1 : 1);
        const nuevoTicket = payload.ticket || ("MCLR-2026-" + String(nuevoId).padStart(4, '0'));
        const subgerenciaCalculada = ValidationDomainService.classifySubgerencia(payload.tipo_servicio, payload.detalle, '');
        
        const nueva = {
          id: nuevoId,
          ticket: nuevoTicket,
          fecha: payload.fecha || new Date().toISOString(),
          tipo_servicio: ValidationDomainService.sanitizeText(payload.tipo_servicio),
          nombre: ValidationDomainService.sanitizeText(payload.nombre),
          contacto: ValidationDomainService.sanitizePhoneNumber(payload.contacto) || payload.contacto || '',
          direccion: ValidationDomainService.sanitizeText(payload.direccion || 'Carmen de la Legua'),
          detalle: ValidationDomainService.sanitizeText(payload.detalle || ''),
          foto: payload.foto || '',
          estado: 'Pendiente',
          cuadrilla: 'Sin Asignar',
          subgerencia: subgerenciaCalculada
        };

        solicitudes.unshift(nueva);
        repo.saveAll(solicitudes);

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, item: nueva }));
        return;
      }

      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Datos insuficientes' }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'JSON malformado' }));
    }
  });
}

function handleCheckExists(req, res, parsedUrl) {
  const query = parsedUrl.searchParams;
  const id = query.get('id');
  const contacto = query.get('contacto');

  let existe = false;
  if (id && repo.bloomFilter.has(id)) {
    existe = repo.getAll().some(s => String(s.id) === String(id));
  } else if (contacto && repo.bloomFilter.has(contacto)) {
    existe = repo.getAll().some(s => String(s.contacto) === String(contacto));
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ exists: existe }));
}

module.exports = {
  handleGet,
  handlePost,
  handleCheckExists
};
