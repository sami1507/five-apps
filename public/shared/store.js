/* Connects an app to the backend in /server when the server is running.
 *
 *   - At startup the app's document is loaded from /api/<app>/state. window.Store.ready resolves afterwards.
 *   - Each change made through UI.createStore is turned into a batch of operations
 *     (upsert, delete, setting) and sent to /api/<app>/sync. The server validates the whole batch
 *     and applies it atomically, so an invalid change never reaches the stored data.
 *   - File mode uses browser storage. A server-backed app keeps pending changes
 *     separate and retries them against the last confirmed revision.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var appKey = root.getAttribute('data-app') || '';
  var online = /^https?:$/.test(location.protocol) && appKey !== '';
  var base = '/api/' + appKey;
  var MAX_OPS = 500;

  var state = {
    mode: 'local',
    snapshot: null,
    badge: null,
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function notify(message, tone) {
    if (window.UI && window.UI.toast) window.UI.toast(message, tone || 'success');
  }

  function ensureBadge() {
    if (state.badge) return state.badge;
    var host = document.querySelector('.sidebar') || document.body;
    var el = document.createElement('div');
    el.className = 'store-status';
    el.setAttribute('role', 'status');
    host.appendChild(el);
    state.badge = el;
    return el;
  }

  var LABELS = {
    remote: 'Saved on the local server',
    saving: 'Saving…',
    saved: 'All changes saved',
    error: 'Changes not saved',
    local: 'Stored in this browser',
  };

  function setStatus(kind) {
    var el = ensureBadge();
    el.dataset.state = kind;
    el.textContent = LABELS[kind] || '';
  }

  function describeFailure(body, status) {
    var message = (body && body.error) || 'HTTP ' + status;
    if (body && body.details && body.details.length) {
      var first = body.details.slice(0, 3).map(function (d) { return d.path + ' ' + d.message; });
      message += ': ' + first.join('; ');
    }
    return message;
  }

  /** Operations that turn `before` into `after`, for the top-level collections and settings of an app. */
  function diff(before, after) {
    var ops = [];
    var keys = Object.keys(after);
    Object.keys(before).forEach(function (key) {
      if (keys.indexOf(key) === -1) keys.push(key);
    });
    keys.forEach(function (key) {
      var prev = before[key];
      var next = after[key];
      if (Array.isArray(prev) || Array.isArray(next)) {
        var prevMap = new Map((prev || []).map(function (r) { return [r.id, r]; }));
        var nextMap = new Map((next || []).map(function (r) { return [r.id, r]; }));
        prevMap.forEach(function (_, id) {
          if (!nextMap.has(id)) ops.push({ op: 'delete', collection: key, id: id });
        });
        nextMap.forEach(function (record, id) {
          var old = prevMap.get(id);
          if (!old || JSON.stringify(old) !== JSON.stringify(record)) {
            ops.push({ op: 'upsert', collection: key, record: record });
          }
        });
      } else if (JSON.stringify(prev) !== JSON.stringify(next)) {
        ops.push({ op: 'setting', key: key, value: next });
      }
    });
    return ops;
  }

  // Keep a confirmed snapshot separate from the editable document. Each tab has
  // its own draft, so an older tab cannot erase another tab's pending changes.
  var prefix = 'five:v1:' + appKey + ':';
  var draft = prefix + 'draft:' + crypto.getRandomValues(new Uint32Array(4)).join('-');
  var cache = prefix + 'confirmed';
  var confirmed = null;
  var current = null;
  var revision = null;
  var persisting = false;
  var sending = false;
  var pending = false;
  var durable = false;
  var timer;
  var panel;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; }
  }

  function remember() {
    durable = false;
    if (!persisting) return;
    try {
      if (pending) {
        localStorage.setItem(draft, JSON.stringify({ revision, confirmed, current }));
        sessionStorage.setItem(prefix + 'active', draft);
        durable = true;
      } else {
        localStorage.setItem(cache, JSON.stringify({ revision, confirmed }));
        localStorage.removeItem(draft);
      }
    } catch (_) {
      if (pending) notify('Storage full or disabled. Keep this tab open until saved.', 'error');
    }
  }

  function download() {
    var url = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = appKey + '-unsaved.json';
    link.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function problem(message, conflict) {
    setStatus('error');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'sync-warning';
      panel.setAttribute('role', 'alert');
      document.body.appendChild(panel);
    }
    panel.hidden = false;
    var description = document.createElement('p');
    description.textContent = message + (durable ? ' Draft kept in this browser.' : ' Keep this tab open.');
    panel.replaceChildren(description);
    function action(label, fn) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = fn;
      panel.appendChild(button);
    }
    if (!conflict) action('Retry', send);
    action('Download draft', download);
    if (conflict) action('Use server copy', function () {
      if (!window.confirm('Discard this draft and load the server copy? Download your edits first.')) return;
      try { localStorage.removeItem(draft); } catch (_) { return; }
      pending = false;
      location.reload();
    });
  }

  function equivalent(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    var keys = Object.keys(a);
    return keys.length === Object.keys(b).length &&
      keys.every(function (key) { return Object.hasOwn(b, key) && equivalent(a[key], b[key]); });
  }

  async function write(path, body, target) {
    var headers = { 'Content-Type': 'application/json' };
    if (revision) headers['If-Match'] = revision;
    var res = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body) });
    var result = await res.json();
    if (!res.ok) {
      // A lost acknowledgement can look like a conflicting retry.
      if (target && (res.status === 409 || res.status === 412)) {
        var check = await fetch(base + '/state', { cache: 'no-store' });
        if (check.ok && check.headers.get('etag') && equivalent(await check.json(), target)) {
          return check.headers.get('etag');
        }
      }
      var error = new Error(describeFailure(result, res.status));
      error.conflict = [409, 412, 404].includes(res.status);
      throw error;
    }
    if (path !== '/reset' && !res.headers.get('etag')) throw new Error('Missing server revision.');
    return res.headers.get('etag');
  }

  async function send() {
    if (!pending || sending) return;
    sending = true;
    setStatus('saving');
    try {
      while (pending) {
        var next = clone(current);
        if (confirmed === null) {
          revision = await write('/init', next, next);
        } else {
          var ops = diff(confirmed, next);
          if (ops.length > MAX_OPS) throw new Error('Too many pending changes for one atomic save. Download your draft.');
          if (ops.length) revision = await write('/sync', { ops }, next);
        }
        confirmed = next;
        pending = !equivalent(current, confirmed);
        remember();
      }
      if (panel) panel.hidden = true;
      setStatus('saved');
    } catch (err) {
      var message = navigator.onLine ? 'Could not save. ' + err.message : 'Offline. Waiting to reconnect.';
      problem(err.conflict ? 'Server data changed. Your edits were not applied.' : message, err.conflict);
    } finally {
      sending = false;
    }
  }

  function edit(doc) {
    current = clone(doc);
    pending = true;
    remember();
    setStatus('saving');
    clearTimeout(timer);
    timer = setTimeout(send, 25);
  }

  function recover() {
    if (!persisting) return null;
    try {
      var own = sessionStorage.getItem(prefix + 'active');
      var keys = Object.keys(localStorage).filter(function (key) { return key.startsWith(prefix + 'draft:'); });
      var key = keys.includes(own) ? own : keys.length === 1 ? keys[0] : null;
      if (!key) return null;
      var data = read(key);
      if (!data || !data.current) return null;
      draft = key;
      sessionStorage.setItem(prefix + 'active', draft);
      return data;
    } catch (_) { return null; }
  }

  async function start() {
    if (!online) { setStatus('local'); return; }
    var res;
    try {
      res = await fetch(base + '/state', { cache: 'no-store', headers: { Accept: 'application/json' } });
    } catch (_) { /* Use the last local copy below. */ }
    var snapshot;
    if (res) {
      persisting = res.headers.get('X-Offline-Storage') === 'local';
      try { localStorage.setItem(prefix + 'protected', String(!persisting)); } catch (_) { /* no storage */ }
      if (res.status !== 404) {
        if (!res.ok || !res.headers.get('etag')) throw new Error('Server data unavailable.');
        snapshot = { revision: res.headers.get('etag'), confirmed: await res.json() };
      }
    } else {
      if (read(prefix + 'protected')) throw new Error('Reconnect and sign in to open this app.');
      snapshot = read(cache);
      persisting = true;
    }
    var saved = recover();
    if (!res && !saved && !snapshot) throw new Error('No offline copy. Reconnect to open this app.');
    state.mode = 'remote';
    revision = snapshot ? snapshot.revision : null;
    confirmed = snapshot ? snapshot.confirmed : null;
    current = clone(confirmed);
    if (saved && !equivalent(saved.current, confirmed)) {
      current = saved.current;
      pending = true;
      durable = true;
      var conflict = !!res && revision !== saved.revision;
      confirmed = saved.confirmed;
      revision = saved.revision;
      if (conflict) problem('Server data changed. Your edits were not applied.', true);
      else if (res) setTimeout(send, 0);
      else problem('Offline. Waiting to reconnect.', false);
    } else {
      if (res && confirmed) remember();
      setStatus(res ? 'remote' : 'local');
    }
    state.snapshot = clone(current);
  }

  window.addEventListener('online', send);
  window.addEventListener('beforeunload', function (event) {
    if (pending && !durable) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  var ready = start().catch(function (err) {
    var message = document.createElement('p');
    message.textContent = err.message;
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry';
    retry.onclick = function () { location.reload(); };
    document.body.replaceChildren(message, retry);
    // Do not launch a seeded app after a failed or unauthorized read.
    return new Promise(function () {});
  });

  window.Store = {
    ready,
    get mode() { return state.mode; },
    takeSnapshot: function () {
      var snapshot = state.snapshot;
      state.snapshot = null;
      return snapshot;
    },
    init: edit,
    sync: edit,
    reset: async function () {
      if (pending || sending) {
        problem('Save your pending edits before resetting.', false);
        return;
      }
      try {
        await write('/reset');
        if (persisting) localStorage.removeItem(cache);
        location.reload();
      } catch (err) { notify('Could not reset: ' + err.message, 'error'); }
    },
  };
})();
