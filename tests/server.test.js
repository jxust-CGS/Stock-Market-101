'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { createServer, resolveRequestPath, parsePort } = require('../server.js');

function request(port, method, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: urlPath, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

test('parsePort：合法端口返回自身，非法值回退默认', () => {
  assert.equal(parsePort('3001', 3000), 3001);
  assert.equal(parsePort('1', 3000), 1);
  assert.equal(parsePort('65535', 3000), 65535);
  assert.equal(parsePort('0', 3000), 3000);
  assert.equal(parsePort('65536', 3000), 3000);
  assert.equal(parsePort('8080', 3000), 8080);
  assert.equal(parsePort('abc', 3000), 3000);
  assert.equal(parsePort('', 3000), 3000);
  assert.equal(parsePort(undefined, 3000), 3000);
});

test('resolveRequestPath：根路径映射到首页，白名单目录可访问', () => {
  const path = require('path');
  assert.equal(resolveRequestPath('/'), path.join(__dirname, '..', 'public', 'index.html'));
  assert.equal(resolveRequestPath(''), path.join(__dirname, '..', 'public', 'index.html'));
  assert.equal(resolveRequestPath('/src/ui/app.js'), path.join(__dirname, '..', 'src', 'ui', 'app.js'));
  assert.equal(resolveRequestPath('/content/cards.js'), path.join(__dirname, '..', 'content', 'cards.js'));
  assert.equal(resolveRequestPath('/css/app.css'), path.join(__dirname, '..', 'public', 'css', 'app.css'));
});

test('resolveRequestPath：拒绝越界、隐藏文件与白名单外路径', () => {
  assert.equal(resolveRequestPath('/package.json'), null);
  assert.equal(resolveRequestPath('/server.js'), null);
  assert.equal(resolveRequestPath('/public'), null);
  assert.equal(resolveRequestPath('/src'), null);
  assert.equal(resolveRequestPath('/../server.js'), null);
  assert.equal(resolveRequestPath('/%2e%2e/server.js'), null);
  assert.equal(resolveRequestPath('/public/%2e%2e/server.js'), null);
  assert.equal(resolveRequestPath('/public/\u0000index.html'), null);
  assert.equal(resolveRequestPath('/%E0%A4%A'), null); // 非法百分号编码
});

test('HTTP：GET / 返回首页 HTML 且带脚本与样式', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const res = await request(port, 'GET', '/');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /^text\/html/);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['cache-control'], 'no-cache');
    assert.match(res.body, /股市新手村/);
    assert.match(res.body, /href="css\/app\.css"/);
    assert.match(res.body, /src="content\/story\.js"/);
    assert.match(res.body, /src="src\/ui\/app\.js"/);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('HTTP：静态脚本带正确 MIME；HEAD 无响应体；404 与 405', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const js = await request(port, 'GET', '/src/ui/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers['content-type'], /^text\/javascript/);
    assert.equal(Number(js.headers['content-length']), Buffer.byteLength(js.body));

    const head = await request(port, 'HEAD', '/css/app.css');
    assert.equal(head.status, 200);
    assert.match(head.headers['content-type'], /^text\/css/);
    assert.ok(Number(head.headers['content-length']) > 0);
    assert.equal(head.body, '');

    const missing = await request(port, 'GET', '/content/nope.js');
    assert.equal(missing.status, 404);

    const secret = await request(port, 'GET', '/package.json');
    assert.equal(secret.status, 404);

    const post = await request(port, 'POST', '/');
    assert.equal(post.status, 405);
    assert.equal(post.headers.allow, 'GET, HEAD');
  } finally {
    await new Promise((r) => server.close(r));
  }
});
