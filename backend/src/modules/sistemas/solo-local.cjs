// Se precarga en cada sistema: obliga a escuchar solo en 127.0.0.1.
// Así nadie puede saltarse el login del portal entrando directo al puerto interno.
const net = require('net');

// Si el portal se cierra, aunque sea de golpe, este sistema también: no quedan procesos sueltos.
process.once('disconnect', () => process.exit(0));

const original = net.Server.prototype.listen;

net.Server.prototype.listen = function listen(...args) {
  const aviso = args.find((a) => typeof a === 'function');
  const opciones = args[0] && typeof args[0] === 'object' ? { ...args[0] } : { port: Number(args[0]) || 0 };
  this.once('listening', () => {
    const dir = this.address();
    if (process.send && dir && typeof dir === 'object' && dir.port) {
      try { process.send({ listo: true, puerto: dir.port }); } catch {}
    }
  });
  return original.call(this, { ...opciones, host: '127.0.0.1' }, ...(aviso ? [aviso] : []));
};
