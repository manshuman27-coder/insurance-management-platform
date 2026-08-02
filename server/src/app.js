const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const db = require('./db');
const router = require('./routes/index');
const { parseBody } = require('./utils/bodyParser');
const { fail } = require('./utils/response');

const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, filePath));

  // prevent path traversal outside PUBLIC_DIR
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

function createServer() {
  db.load();

  return http.createServer(async (req, res) => {
    // basic CORS so the static frontend (or an external client) can call the API freely
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    const parsed = url.parse(req.url, true);
    const pathname = parsed.pathname;
    req.query = parsed.query;

    if (!pathname.startsWith('/api/')) {
      return serveStatic(req, res, pathname);
    }

    try {
      if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
        const { body, files } = await parseBody(req);
        req.body = body;
        req.files = files;
      } else {
        req.body = {};
        req.files = [];
      }
      await router.handle(req, res, pathname);
    } catch (e) {
      console.error(e);
      fail(res, 500, e.message || 'Internal server error');
    }
  });
}

module.exports = { createServer };
