'use strict';

/* ---------- Tailwise server (Supabase). If the server cannot be reached the site keeps working on this device only ---------- */
const CLOUD = { url: 'https://uqxhcsawcplxldumyxtt.supabase.co', key: 'sb_publishable_iunPvEgN81icuGNAxnhmuw_SthoSmgb' };
const cloud = { on: false, sess: null, shelter: null, pushed: {}, known: {}, pushedInq: {}, pushedOut: {}, pushedShelter: '', chain: Promise.resolve(), pulledAt: 0, sig: '', recs0: {}, syncMsg: '', syncBad: false, timer: null };
const numId = (u) => parseInt(String(u).replace(/-/g, '').slice(0, 12), 16);
const assignId = (d) => { d.cid = uid(); d.id = numId(d.cid); return d; };
const DB_INQ = { invited: 'contacted', contacted: 'contacted', closed: 'closed', new: 'new' };

async function api(path, o) {
  o = o || {};
  if (cloud.sess && !o.anon && cloud.sess.expires_at * 1000 - Date.now() < 60000 && !o.noRefresh) await refreshSess();
  const h = { apikey: CLOUD.key, 'Content-Type': 'application/json' };
  if (cloud.sess && !o.anon) h.Authorization = 'Bearer ' + cloud.sess.access_token;
  Object.assign(h, o.headers || {});
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), o.timeout || 20000);
  try {
    const body = o.body == null ? undefined : (typeof o.body === 'string' || o.body instanceof Blob ? o.body : JSON.stringify(o.body));
    const r = await fetch(CLOUD.url + path, { method: o.method || 'GET', headers: h, body, signal: ctl.signal });
    const text = r.status === 204 ? '' : await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch (_) {}
    if (!r.ok) { const e = new Error((j && (j.message || j.msg || j.error_description || j.error)) || 'Server said ' + r.status); e.status = r.status; e.code = j && (j.code || j.error_code); throw e; }
    return j;
  } finally { clearTimeout(t); }
}
function setSess(j) {
  cloud.sess = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: j.user || (cloud.sess && cloud.sess.user) };
  store.set('sess', cloud.sess);
}
function dropSess() { cloud.sess = null; cloud.shelter = null; store.del('sess'); }
async function refreshSess() {
  if (!cloud.sess) return;
  try { setSess(await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', anon: true, body: { refresh_token: cloud.sess.refresh_token } })); }
  catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { dropSess(); MY_SHELTER = 0; state.auth = false; } throw e; }
}
const authSignUp = (email, pw, meta) => api('/auth/v1/signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', anon: true, body: { email, password: pw, data: meta } });
const authSignIn = async (email, pw) => setSess(await api('/auth/v1/token?grant_type=password', { method: 'POST', anon: true, body: { email, password: pw } }));
const authRecover = (email) => api('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', anon: true, body: { email } });
async function absorbHash() {
  const m = /access_token=([^&]+).*refresh_token=([^&]+)/.exec(location.hash || ''); if (!m) return;
  try {
    const at = decodeURIComponent(m[1]), rt = decodeURIComponent(m[2]);
    const u = await api('/auth/v1/user', { anon: true, headers: { Authorization: 'Bearer ' + at } });
    const ex = /expires_at=(\d+)/.exec(location.hash);
    setSess({ access_token: at, refresh_token: rt, expires_at: ex ? +ex[1] : 0, expires_in: 3600, user: u });
    history.replaceState(null, '', location.pathname + location.search);
  } catch (_) {}
}

/* ---------- row mapping ---------- */
const nn = (v) => (v === true || v === false ? v : null);
function shelterRow(s) { return { name: s.name, kind: s.kind, zip: s.zip, lat: s.lat, lon: s.lon, address: s.address || '', contact: s.contact, email: s.email, phone: s.phone || '' }; }
function fromShelter(r) { return { id: numId(r.id), cid: r.id, name: r.name, kind: r.kind, zip: r.zip, lat: r.lat, lon: r.lon, address: r.address || '', contact: r.contact, email: r.email, phone: r.phone || '', verified: !!r.verified, owner: r.owner_id }; }
function dogRow(d, shelterCid) {
  const w = +d.w, a = +d.age; if (!(w > 0 && w < 300) || !(a >= 0 && a < 30) || !d.name) return null;
  return { id: d.cid, shelter_id: shelterCid, name: d.name, sex: d.sex || '', weight_lb: w, age_years: a, mix: d.mix || 'Mixed breed', energy: d.energy || 2, apt: nn(d.apt), kids: nn(d.kids), cats: nn(d.cats), dogs_ok: nn(d.dogs), house: d.house || '', leash: d.leash || '',
    bio: d.bio || '', routine: d.routine || '', quirk: d.quirk || '', photo_path: d.photo && d.photo.indexOf('data:') !== 0 ? d.photo : '', status: d.status === 'hold' ? 'hold' : 'available', intake_date: d.intake || iso(TODAY), deadline: d.deadline || null, confirmed_at: d.confirmed || nowStamp(),
    fee_sponsored: !!d.fee, med: d.med, hist: d.hist || [], barriers: d.barriers || [], reviewed: !!d.reviewed, listing: d.listing || {} };
}
function fromDog(r) {
  const d = blankDog(), keep = cloud.recs0[numId(r.id)] || [];
  Object.assign(d, { id: numId(r.id), cid: r.id, sid: numId(r.shelter_id), name: r.name, sex: r.sex || '', w: +r.weight_lb, age: +r.age_years, mix: r.mix || '', energy: r.energy, apt: nn(r.apt), kids: nn(r.kids), cats: nn(r.cats), dogs: nn(r.dogs_ok), house: r.house || '', leash: r.leash || '', h: hueOf(r.name),
    bio: r.bio || '', routine: r.routine || '', quirk: r.quirk || '', photo: r.photo_path || '', status: r.status, intake: r.intake_date, deadline: r.deadline || '', confirmed: r.confirmed_at, fee: !!r.fee_sponsored,
    hist: r.hist || [], recs: keep, barriers: r.barriers || [], reviewed: !!r.reviewed, listing: Object.assign({ views: '', apps: '', declined: '', note: '' }, r.listing || {}) });
  d.med = Object.assign(d.med, r.med || {}); return ensureBarriers(d);
}
function outRow(o, sidCid) {
  const dsn = Object.assign({}, o.dog || {}, { _name: o.dogName, _reason: o.reason || '', _fit: o.fit == null ? null : o.fit, _days: o.days === '' ? null : o.days });
  return { id: o.id, dog_id: o.dogCid && cloud.known[o.dogCid] ? o.dogCid : null, shelter_id: sidCid, kind: o.kind, status: o.status || 'unknown', decided_on: o.date, days_in: o.dog && o.dog.stay != null ? Math.round(o.dog.stay) : null, dog_snapshot: dsn, adopter: o.adopter && o.adopter.consent ? o.adopter : null };
}
function fromOut(r) {
  const s = Object.assign({}, r.dog_snapshot || {}), nm = s._name, rs = s._reason, ft = s._fit, dy = s._days; delete s._name; delete s._reason; delete s._fit; delete s._days;
  return { id: r.id, dogId: r.dog_id ? numId(r.dog_id) : 0, dogCid: r.dog_id, dogName: nm || 'A dog', sid: numId(r.shelter_id), kind: r.kind, date: r.decided_on, dog: s, adopter: r.adopter, fit: ft, status: r.status, reason: rs || '', days: dy == null ? '' : dy };
}
function fromInq(r) { return { id: r.id, dogId: numId(r.dog_id), name: r.adopter_name, contact: r.contact, intent: r.intent || '', msg: r.message || '', date: r.created_at, status: r.status === 'contacted' ? 'invited' : r.status, snap: r.snapshot || null, cloud: true, synced: true }; }

/* ---------- pull: what everyone can see, plus the signed-in shelter's own inbox and outcomes ---------- */
async function loadMine() {
  const u = cloud.sess.user, rows = await api('/rest/v1/shelters?select=*&owner_id=eq.' + u.id);
  let r = rows && rows[0], m = (u.user_metadata && u.user_metadata.org) || null;
  if (!r && m) { const made = await api('/rest/v1/shelters', { method: 'POST', headers: { Prefer: 'return=representation' }, body: Object.assign({ id: uid(), owner_id: u.id }, m) }); r = made && made[0]; }
  return r || null;
}
async function pull(force) {
  if (cloud.sess) await syncOwn();
  const jobs = [api('/rest/v1/shelters?select=*&limit=1000', { anon: true }), api('/rest/v1/dogs?select=*&status=in.(available,hold)&order=created_at&limit=2000', { anon: !cloud.sess })];
  if (cloud.sess && cloud.shelter) jobs.push(api('/rest/v1/inquiries?select=*&order=created_at.desc&limit=500'), api('/rest/v1/outcomes?select=*&order=created_at.desc&limit=2000'));
  const [sh, dg, iq, ou] = await Promise.all(jobs);
  const sig = JSON.stringify([sh, dg, iq, ou]);
  cloud.pulledAt = Date.now(); if (!force && sig === cloud.sig) return false; cloud.sig = sig;
  DOGS.forEach((d) => { if (d.recs && d.recs.length) cloud.recs0[d.id] = d.recs; });
  SHELTERS = sh.map(fromShelter); DOGS = dg.map(fromDog);
  if (cloud.shelter) { const mine = SHELTERS.filter((s) => s.cid === cloud.shelter.id)[0]; if (mine) cloud.shelter = Object.assign({}, cloud.shelter, { verified: mine.verified }); }
  cloud.pushed = {}; DOGS.forEach((d) => { if (cloud.shelter && d.sid === MY_SHELTER) { const row = dogRow(d, cloud.shelter.id); if (row) cloud.pushed[d.cid] = JSON.stringify(row); cloud.known[d.cid] = 1; } });
  { const ms = cloud.shelter && SHELTERS.filter((s) => s.cid === cloud.shelter.id)[0]; cloud.pushedShelter = ms ? JSON.stringify(shelterRow(ms)) : ''; }
  if (iq) { const mineI = iq.map(fromInq), ids = {}; mineI.forEach((q) => { ids[q.id] = 1; cloud.pushedInq[q.id] = DB_INQ[q.status]; });
    state.inquiries = state.inquiries.filter((q) => !ids[q.id] && !(q.cloud && shelter(dogById(q.dogId) ? dogById(q.dogId).sid : 0).id === MY_SHELTER)).concat(mineI); }
  if (ou) { const mo = ou.map(fromOut); mo.forEach((o) => { cloud.pushedOut[o.id] = JSON.stringify(outRow(o, cloud.shelter.id)); }); state.outcomes = state.outcomes.filter((o) => o.sid !== MY_SHELTER).concat(mo); }
  return true;
}
const pullSoon = async (force) => { cloud.chain = cloud.chain.then(() => pull(force)).catch((e) => { setSync('Could not reach the server: ' + e.message, true); return false; }); const changed = await cloud.chain; if (changed) { buildQueue(); updateBadges(); rerender(); } };

/* ---------- push: the signed-in shelter's own changes ---------- */
function setSync(msg, bad) { cloud.syncMsg = msg; cloud.syncBad = !!bad; const el = document.getElementById('syncchip'); if (el) { el.textContent = msg; el.classList.toggle('bad', !!bad); } }
function cloudSoon() { if (!cloud.on || !cloud.sess || !cloud.shelter) return; setSync('Saving…', false); clearTimeout(cloud.timer); cloud.timer = setTimeout(() => { cloud.chain = cloud.chain.then(syncOwn).catch((e) => { setSync('Not saved: ' + e.message + '. Your changes are kept on this device. Edit anything to retry.', true); }); }, 700); }
async function uploadPhoto(d) {
  const b = await (await fetch(d.photo)).blob(), path = cloud.shelter.id + '/' + d.cid + '-' + Date.now() + '.jpg';
  await api('/storage/v1/object/photos/' + path, { method: 'POST', body: b, headers: { 'Content-Type': b.type || 'image/jpeg', 'x-upsert': 'true' } });
  return CLOUD.url + '/storage/v1/object/public/photos/' + path;
}
async function syncOwn() {
  if (!cloud.on || !cloud.sess || !cloud.shelter) return;
  const sc = cloud.shelter.id, mineS = SHELTERS.filter((s) => s.cid === sc)[0];
  if (!mineS || !cloud.pushedShelter) return; /* not loaded from the server yet: never write placeholders over the real row */
  const mine = DOGS.filter((d) => d.sid === MY_SHELTER), rows = [], keys = {}, skipped = [];
  const sk = JSON.stringify(shelterRow(mineS));
  if (sk !== cloud.pushedShelter) { await api('/rest/v1/shelters?id=eq.' + sc, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: shelterRow(mineS) }); cloud.pushedShelter = sk; }
  for (const d of mine) {
    if (!d.cid) assignId(d);
    if (d.photo && d.photo.indexOf('data:') === 0) { try { d.photo = await uploadPhoto(d); } catch (e) { skipped.push(d.name + ' photo'); } }
    const row = dogRow(d, sc); if (!row) { skipped.push(d.name || 'a dog'); continue; }
    const k = JSON.stringify(row); if (cloud.pushed[d.cid] !== k) { rows.push(row); keys[d.cid] = k; }
  }
  if (rows.length) { await api('/rest/v1/dogs?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: rows }); Object.assign(cloud.pushed, keys); rows.forEach((r) => { cloud.known[r.id] = 1; }); }
  const gone = Object.keys(cloud.pushed).filter((c) => !mine.some((d) => d.cid === c));
  if (gone.length) { await api('/rest/v1/dogs?id=in.(' + gone.join(',') + ')', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: 'removed' } }); gone.forEach((c) => { delete cloud.pushed[c]; }); }
  const qs = state.inquiries.filter((q) => q.cloud && cloud.pushedInq[q.id] !== DB_INQ[q.status]);
  for (const q of qs) { await api('/rest/v1/inquiries?id=eq.' + q.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: DB_INQ[q.status] || 'new' } }); cloud.pushedInq[q.id] = DB_INQ[q.status]; }
  const os = [], okeys = {}; state.outcomes.filter((o) => o.sid === MY_SHELTER).forEach((o) => { const r = outRow(o, sc), k = JSON.stringify(r); if (cloud.pushedOut[o.id] !== k) { os.push(r); okeys[o.id] = k; } });
  if (os.length) { await api('/rest/v1/outcomes?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: os }); Object.assign(cloud.pushedOut, okeys); }
  if (skipped.length) setSync('Saved, except: ' + skipped.join(', ') + '. Each needs a weight, an age under 30 and a name.', true); else setSync('All changes saved to Tailwise', false);
}
async function pushInquiry(q, d) {
  const sh = shelter(d.sid); if (!cloud.on || !d.cid || !sh.cid) return false;
  await api('/rest/v1/inquiries', { method: 'POST', anon: true, headers: { Prefer: 'return=minimal' }, body: { id: q.id, dog_id: d.cid, shelter_id: sh.cid, adopter_name: q.name, contact: q.contact, intent: q.intent || '', message: q.msg || '', snapshot: state.profile.consent ? q.snap : null } });
  q.synced = true; persist(); return true;
}
async function retryInquiries() { for (const q of state.inquiries.filter((x) => !x.synced && !x.cloud)) { const d = dogById(q.dogId); if (d) { try { await pushInquiry(q, d); } catch (_) {} } } }

/* ---------- shelter account actions ---------- */
async function afterSignIn() {
  const r = await loadMine();
  if (!r) throw new Error('No shelter is attached to this account. Register a shelter first.');
  cloud.shelter = { id: r.id, verified: !!r.verified }; MY_SHELTER = numId(r.id); state.auth = true; state.gate = 'signin';
  await pull(true); buildQueue(); updateBadges();
}
async function cloudDeleteShelter() {
  await cloud.chain.catch(() => {}); await api('/rest/v1/shelters?id=eq.' + cloud.shelter.id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}

/* ---------- start-up: choose server mode only if the server answers ---------- */
async function cloudInit() {
  try { await api('/rest/v1/shelters?select=id&limit=1', { anon: true, timeout: 8000 }); } catch (_) { return; }
  cloud.on = true;
  const legacyDogs = DOGS.filter((d) => !d.cid), legacySh = SHELTERS.filter((s) => !s.cid);
  DOGS.filter((d) => d.cid).forEach((d) => { if (d.recs && d.recs.length) cloud.recs0[d.id] = d.recs; });
  if (legacyDogs.length) state.legacy = { shelters: legacySh, dogs: legacyDogs };
  DOGS = []; SHELTERS = [];
  const note = document.getElementById('modeNote'); if (note) note.textContent = 'Live pilot. Dogs shown here come from shelters registered on Tailwise. Your quiz answers stay in this browser.';
  await absorbHash();
  if (!cloud.sess) { try { cloud.sess = await store.get('sess'); } catch (_) {} }
  try {
    if (cloud.sess) { await refreshSess(); await afterSignIn(); } else await pull(true);
  } catch (e) { if (cloud.sess && e.status !== 401 && e.status !== 403 && !/No shelter/.test(e.message)) setSync('Could not reach the server: ' + e.message, true); else { dropSess(); MY_SHELTER = 0; state.auth = false; } try { await pull(true); } catch (_) {} }
  buildQueue(); updateBadges(); persist(); rerender(); retryInquiries();
}
