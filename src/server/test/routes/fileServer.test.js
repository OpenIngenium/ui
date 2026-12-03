const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const request = require('supertest');
const { loadWithEnv } = require('../helpers/loadWithEnv');

function buildApp(env = {}) {
  const [fileServerRoutes] = loadWithEnv(env, ['../../src/routes/fileServer']);
  const app = express();
  app.use('/file_server', fileServerRoutes);
  app.use((req, res) => res.status(404).send('not found'));
  return app;
}

function rawGet(app, path) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => {
      http.get({ host: '127.0.0.1', port: server.address().port, path }, (res) => {
        res.resume();
        res.on('end', () => {
          server.close();
          resolve({ status: res.statusCode, headers: res.headers });
        });
      }).on('error', (err) => {
        server.close();
        reject(err);
      });
    });
  });
}

test('GET /file_server/:path sets X-Accel-Redirect to the internal location and returns no body', async () => {
  const res = await request(buildApp()).get('/file_server/execution-1/log.txt');

  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers['x-accel-redirect'], '/file_server_internal/execution-1/log.txt');
  assert.strictEqual(res.text, '');
});

test('GET /file_server/:path preserves nested path segments', async () => {
  const res = await request(buildApp()).get('/file_server/a/b/c.png');

  assert.strictEqual(res.headers['x-accel-redirect'], '/file_server_internal/a/b/c.png');
});

test('GET /file_server/:path re-encodes each segment (spaces, %, ?, #, unicode)', async () => {
  const app = buildApp();
  const cases = [
    ['/file_server/b/d/my%20file.png', '/file_server_internal/b/d/my%20file.png'],
    ['/file_server/b/d/100%25.png', '/file_server_internal/b/d/100%25.png'],
    ['/file_server/b/d/what%3F%23.png', '/file_server_internal/b/d/what%3F%23.png'],
    ['/file_server/b/d/%C3%A9.png', '/file_server_internal/b/d/%C3%A9.png'],
    ['/file_server/b/%252e%252e/x', '/file_server_internal/b/%252e%252e/x'],
  ];
  for (const [url, expected] of cases) {
    const res = await request(app).get(url);
    assert.strictEqual(res.headers['x-accel-redirect'], expected, url);
  }
});

test('GET /file_server/:path ignores empty segments (double or trailing slashes)', async () => {
  const app = buildApp();
  for (const [url, expected] of [
    ['/file_server/b//d/x.png', '/file_server_internal/b/d/x.png'],
    ['/file_server//b/d/x.png', '/file_server_internal/b/d/x.png'],
    ['/file_server/b/d/x.png/', '/file_server_internal/b/d/x.png'],
  ]) {
    const res = await request(app).get(url);
    assert.strictEqual(res.headers['x-accel-redirect'], expected, url);
  }
});

test('GET /file_server/:path refuses dot segments, an empty path, backslashes and control characters', async () => {
  const app = buildApp();
  const urls = [
    '/file_server/b/%2e%2e/%2e%2e/secret',
    '/file_server/b/..%2fsecret',
    '/file_server/b/./x',
    '/file_server/b%5cx',
    '/file_server/b/x%00.png',
    '/file_server/b/x%0a.png',
    '/file_server/',
  ];
  for (const url of urls) {
    const res = await rawGet(app, url);
    assert.strictEqual(res.status, 404, url);
    assert.strictEqual(res.headers['x-accel-redirect'], undefined, url);
  }
});

test('with MEDIA_BUCKET set only paths under that bucket are served', async () => {
  const app = buildApp({ MEDIA_BUCKET: 'ingenium-media' });

  const ok = await request(app).get('/file_server/ingenium-media/2026-11-30/uuid/log.txt');
  assert.strictEqual(ok.headers['x-accel-redirect'], '/file_server_internal/ingenium-media/2026-11-30/uuid/log.txt');

  for (const url of ['/file_server/other-bucket/x.txt', '/file_server/ingenium-media-2/x.txt', '/file_server/x.txt']) {
    const res = await request(app).get(url);
    assert.strictEqual(res.status, 404, url);
    assert.strictEqual(res.headers['x-accel-redirect'], undefined, url);
  }
});
