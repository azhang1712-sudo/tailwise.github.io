'use strict';

/* ---------- tiny helpers ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return iso(d); };
const parseISO = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const daysFrom = (s) => { const d = parseISO(s); return d ? Math.round((d - TODAY) / 86400000) : null; };
const fmtDate = (s) => { const d = parseISO(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));
const clone = (o) => JSON.parse(JSON.stringify(o));
const sizeText = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
function daysSince(ts) {
  const t = ts ? new Date(ts) : null; if (!t || isNaN(t)) return 999;
  return Math.max(0, Math.round((TODAY - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000));
}
const agoText = (ts) => { const n = daysSince(ts); return n === 999 ? 'never' : n === 0 ? 'today' : n === 1 ? '1 day ago' : n + ' days ago'; };
const nowStamp = () => new Date().toISOString();

/* ---------- storage: IndexedDB with an in-memory fallback ---------- */
const store = (function () {
  const mem = {}; let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('tailwise', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then((db) => new Promise((res, rej) => {
      const q = fn(db.transaction('kv', mode).objectStore('kv'));
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    }));
  }
  return {
    get: (k) => tx('readonly', (s) => s.get(k)).catch(() => mem[k]),
    set: (k, v) => { mem[k] = v; return tx('readwrite', (s) => s.put(v, k)).catch(() => {}); },
    del: (k) => { delete mem[k]; return tx('readwrite', (s) => s.delete(k)).catch(() => {}); }
  };
})();
