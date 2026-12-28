/**
 * Zero-dependency local development server for DHANYA frontend.
 * - Serves static assets from ./frontend
 * - Proxies /api/* requests to Spring Boot backend (default http://127.0.0.1:8080)
 * - Provides SPA History API fallback to index.html for all client routes
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.FRONTEND_PORT || 3000);
const API_TARGET_HOST = process.env.API_HOST || '127.0.0.1';
const API_TARGET_PORT = Number(process.env.API_PORT || 8080);
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff'
};

function proxyApi(req, res) {
  const options = {
    hostname: API_TARGET_HOST,
    port: API_TARGET_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `${API_TARGET_HOST}:${API_TARGET_PORT}` }
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      status: 502,
      error: 'Bad Gateway',
      message: `Cannot reach backend API at http://${API_TARGET_HOST}:${API_TARGET_PORT}. Make sure the Spring Boot server is running.`
    }));
  });

  req.pipe(proxyReq, { end: true });
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath.startsWith('/api/')) {
    return proxyApi(req, res);
  }

  // Normalize and prevent path traversal
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let candidate = path.join(ROOT, safePath === '/' ? 'index.html' : safePath);

  if (!candidate.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return sendFile(res, candidate);
  }

  // Allow direct /login and /register without .html extension
  if (urlPath === '/login') {
    return sendFile(res, path.join(ROOT, 'login.html'));
  }
  if (urlPath === '/register') {
    return sendFile(res, path.join(ROOT, 'register.html'));
  }

  // SPA fallback for client-side routes
  if (!path.extname(urlPath)) {
    return sendFile(res, path.join(ROOT, 'index.html'));
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`DHANYA Frontend running at http://localhost:${PORT}`);
  console.log(`Proxying /api/* -> http://${API_TARGET_HOST}:${API_TARGET_PORT}`);
});
