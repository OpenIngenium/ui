const test = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('../src/app');

test('the legacy proxy routes are not mounted', () => {
  const app = createApp();
  const sources = app._router.stack.map((layer) => layer.regexp.source);
  for (const prefix of ['core', 'dictionary_service', 'authentication_service']) {
    assert.ok(!sources.some((src) => src.includes(`\\/${prefix}\\/`) || src.includes(`\\/${prefix}?`)), prefix);
  }
});

test('the legacy route modules are gone', () => {
  for (const name of ['core', 'dictService', 'authService']) {
    assert.throws(() => require.resolve(`../src/routes/${name}`), { code: 'MODULE_NOT_FOUND' });
  }
});
