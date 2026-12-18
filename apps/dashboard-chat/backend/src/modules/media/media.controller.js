// modules/media/media.controller.js
const https = require('https');
const http = require('http');

function handleFotoProxy(req, res, parsedUrl) {
  const targetUrl = parsedUrl.searchParams.get('url');
  if (!targetUrl) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Falta parámetro url');
    return;
  }

  try {
    const parsedTarget = new URL(targetUrl);
    const client = parsedTarget.protocol === 'https:' ? https : http;

    client.get(targetUrl, (proxyRes) => {
      if (proxyRes.statusCode >= 300 && proxyRes.statusCode < 400 && proxyRes.headers.location) {
        client.get(proxyRes.headers.location, (redRes) => {
          res.writeHead(redRes.statusCode, {
            'Content-Type': redRes.headers['content-type'] || 'image/jpeg',
            'Cache-Control': 'public, max-age=86400'
          });
          redRes.pipe(res);
        }).on('error', () => {
          res.writeHead(502);
          res.end();
        });
        return;
      }

      res.writeHead(proxyRes.statusCode, {
        'Content-Type': proxyRes.headers['content-type'] || 'image/jpeg',
        'Cache-Control': 'public, max-age=86400'
      });
      proxyRes.pipe(res);
    }).on('error', () => {
      res.writeHead(502);
      res.end();
    });
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('URL inválida');
  }
}

module.exports = { handleFotoProxy };
