// modules/auth/auth.controller.js
const LoginUseCase = require('../../application/use-cases/LoginUseCase');

function handleLogin(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 1024 * 1024) req.destroy();
  });
  req.on('end', () => {
    try {
      const credentials = JSON.parse(body || '{}');
      const result = LoginUseCase.execute(credentials);
      if (result.ok) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } else {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      }
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Formato JSON inválido' }));
    }
  });
}

module.exports = { handleLogin };
