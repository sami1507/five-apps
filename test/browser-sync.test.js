'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { webcrypto } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const script = fs.readFileSync(path.join(__dirname, '../public/shared/store.js'), 'utf8');

function storage() {
  return Object.create({
    getItem(k) { return this[k] ?? null; },
    setItem(k, v) { this[k] = v; },
    removeItem(k) { delete this[k]; },
  });
}

async function browser(localStorage, fetch) {
  const listeners = {};
  const element = () => ({ dataset: {}, appendChild() {}, setAttribute() {}, replaceChildren() {} });
  const document = {
    documentElement: { getAttribute: () => 'crm' },
    querySelector: element, createElement: element, body: element(),
  };
  const window = { addEventListener(name, fn) { listeners[name] = fn; } };
  vm.runInNewContext(script, {
    window, document, navigator: { onLine: true }, location: { protocol: 'http:' },
    fetch, localStorage, sessionStorage: storage(), crypto: webcrypto, setTimeout, clearTimeout,
  });
  await window.Store.ready;
  return { store: window.Store, listeners };
}

const initial = { contacts: [{ id: 'c1', name: 'Original' }] };
const edited = { contacts: [{ id: 'c1', name: 'Changed' }] };
const response = (data, revision, mode = 'local') => new Response(JSON.stringify(data), {
  headers: { ETag: revision, 'X-Offline-Storage': mode },
});

test('offline changes survive closing and reopening, then sync against the original revision', async () => {
  const disk = storage();
  let connected = true;
  const writes = [];
  const fetch = async (url, options) => {
    if (!connected) throw new Error('offline');
    if (url.endsWith('/state')) return response(initial, '"1"');
    writes.push(options);
    return response({ applied: 1 }, '"2"');
  };
  const first = await browser(disk, fetch);
  connected = false;
  first.store.sync(edited);
  await delay(50);
  const next = await browser(disk, fetch);
  assert.equal(next.store.takeSnapshot().contacts[0].name, 'Changed');
  connected = true;
  await next.listeners.online();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].headers['If-Match'], '"1"');
  assert.deepEqual(JSON.parse(writes[0].body).ops[0].record, edited.contacts[0]);
  assert.equal(Object.keys(disk).some(k => k.includes('draft:')), false);
});

test('protected data and failed edits stay out of local storage', async () => {
  const disk = storage();
  const page = await browser(disk, async (url) => {
    if (url.endsWith('/state')) return response(initial, '"1"', 'disabled');
    throw new Error('offline');
  });
  page.store.sync(edited);
  await delay(50);
  assert.doesNotMatch(JSON.stringify(disk), /Original|Changed/);
  let warned = false;
  page.listeners.beforeunload({ preventDefault() { warned = true; } });
  assert.ok(warned);
});
