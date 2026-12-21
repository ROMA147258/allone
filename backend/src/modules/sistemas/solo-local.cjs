// Se precarga en cada sistema: en Linux usa socket Unix local; en Windows escucha solo en 127.0.0.1.
// Así nadie puede saltarse el login del portal entrando directo al puerto interno, y funciona bajo firewalls de hosting.
const fs = require('fs');
const net = require('net');

// Si el portal se cierra, aunque sea de golpe, este sistema también: no quedan procesos sueltos.
process.once('disconnect', () => process.exit(0));

const original = net.Server.prototype.listen;
const socket = process.env.PORTAL_SOCKET;
let socketUsado = false;

net.Server.prototype.listen = function listen(...args) {
  const aviso = args.find((a) => typeof a === 'function');
  this.once('listening', () => {
    const dir = this.address();
    if (process.send && dir) {
      const destino = typeof dir === 'string' ? dir : dir.port;
      if (destino) {
        try { process.send({ listo: true, puerto: destino }); } catch {}
      }
    }
  });
  if (socket && !socketUsado) {
    socketUsado = true;
    try { fs.unlinkSync(socket); } catch {}
    return original.call(this, socket, ...(aviso ? [aviso] : []));
  }
  const opciones = args[0] && typeof args[0] === 'object' ? { ...args[0] } : { port: Number(args[0]) || 0 };
  return original.call(this, { ...opciones, host: '127.0.0.1' }, ...(aviso ? [aviso] : []));
};
