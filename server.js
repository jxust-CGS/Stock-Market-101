/* 股市新手村 · 本地静态服务（仅用 Node 内置模块，无第三方依赖）
 * Node 只负责启动与托管页面/静态资源，不承载业务逻辑、不保存进度。
 * 用法：npm start  →  http://localhost:3000
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const ALLOWED_TOP = ['public', 'src', 'content'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function parsePort(value, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 65535 ? n : fallback;
}

function resolveRequestPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch (e) {
    return null;
  }
  if (decoded.indexOf('\0') !== -1) return null;

  let rel = decoded;
  if (rel === '/' || rel === '') rel = '/public/index.html';
  // 只允许访问白名单目录下的文件
  const normalized = path.posix.normalize(rel);
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  // 样式资源放在 public/css 下，页面里用 /css/app.css 引用
  if (parts[0] === 'css') parts.unshift('public');
  if (ALLOWED_TOP.indexOf(parts[0]) === -1) return null;

  const abs = path.resolve(ROOT, parts.join(path.sep));
  for (let i = 0; i < ALLOWED_TOP.length; i++) {
    const base = path.resolve(ROOT, ALLOWED_TOP[i]);
    if (abs === base) return null; // 目录本身不列目录
    if (abs.indexOf(base + path.sep) === 0) return abs;
  }
  return null;
}

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache'
  }, headers || {}));
  res.end(body);
}

function createServer() {
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }

    let pathname;
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch (e) {
      send(res, 400, 'Bad Request');
      return;
    }

    const abs = resolveRequestPath(pathname);
    if (!abs) {
      send(res, 404, 'Not Found');
      return;
    }

    fs.stat(abs, (err, stat) => {
      if (err || !stat.isFile()) {
        send(res, 404, 'Not Found');
        return;
      }
      const type = MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(abs);
      stream.on('error', () => {
        if (!res.headersSent) send(res, 500, 'Internal Server Error');
        else res.destroy();
      });
      stream.pipe(res);
    });
  });
}

if (require.main === module) {
  const port = parsePort(process.env.PORT, 3000);
  const host = process.env.HOST || '127.0.0.1';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`股市新手村已启动： http://localhost:${port}`);
    console.log('按 Ctrl+C 停止服务。');
  });
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`端口 ${port} 已被占用，可以用 PORT=3001 npm start 换一个端口。`);
    } else {
      console.error('服务启动失败：', err && err.message ? err.message : err);
    }
    process.exitCode = 1;
  });
}

module.exports = { createServer, resolveRequestPath, parsePort, MIME };
