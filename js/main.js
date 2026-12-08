'use strict';

/* ---------- navigation and events ---------- */
function renderWelcome() { $('w-continue').hidden = !(state.profile.done && state.profile.known.zip); }
function rerender() {
  const v = state.view;
  if (v === 'welcome') renderWelcome(); else if (v === 'quiz') renderQuiz(); else if (v === 'deck') renderDeck(); else if (v === 'browse') renderBrowse(); else if (v === 'why') renderWhy();
  else if (v === 'saved') renderSaved(); else if (v === 'shelters') renderShelters();
}
function setView(v) {
  state.view = v;
  ['welcome', 'quiz', 'deck', 'browse', 'why', 'saved', 'shelters'].forEach((id) => { $(id).hidden = v !== id; });
  const cur = { welcome: 'find', quiz: 'find', deck: 'find', browse: 'browse', why: 'why', saved: 'saved', shelters: 'shelters' }[v];
  ['find', 'browse', 'why', 'saved', 'shelters'].forEach((t) => $('tab-' + t).setAttribute('aria-current', t === cur ? 'true' : 'false'));
  $('app').classList.toggle('wide', v === 'shelters' && state.auth);
  $('app').classList.toggle('mid', v === 'browse' || v === 'why');
  rerender(); updateBadges(); window.scrollTo({ top: 0 });
  if (v === 'saved') checkMatches();
}
function copyText(ta) {
  ta.focus(); ta.select();
  const ok = () => toast('Copied.'), manual = () => { let done = false; try { done = document.execCommand('copy'); } catch (_) {} toast(done ? 'Copied.' : 'Press Ctrl or Cmd + C to copy.'); };
  try { navigator.clipboard.writeText(ta.value).then(ok, manual); } catch (_) { manual(); }
}
function shareAllText() {
  const list = baseListAll().filter(isUrgent).sort((a, b) => dLeft(a) - dLeft(b));
  return 'Dogs on the euthanasia list near ZIP ' + state.profile.zip + ', soonest first:\n\n' + list.map((d) => '• ' + d.name + ', ' + ageText(d.age) + ' ' + d.mix + ', ' + shelter(d.sid).name + ': ' + leftText(dLeft(d)).toLowerCase()).join('\n') + '\n\nAdopt, foster, or share. Shared from Tailwise';
}
function setSaved(id, on) {
  const i = state.saved.indexOf(id);
  if (on && i < 0) state.saved.push(id); else if (!on && i > -1) state.saved.splice(i, 1);
  persist(); updateBadges();
}

const H = {
  view: (d) => setView(d.v),
  chip: (d) => chipClick(+d.i),
  forget: (d) => forget(d.k),
  profile: (d) => openProfile(+d.id),
  preview: (d) => openProfile(+d.id, true),
  inquire: (d) => openInquiry(+d.id),
  share: (d) => { const x = dogById(+d.id); if (x) openShare(shareText(x), 'Share ' + x.name); },
  'share-all': () => openShare(shareAllText(), 'Share the urgent list'),
  copy: () => copyText($('share-text')),
  close: () => closeSheet(),
  unsave: (d) => { setSaved(+d.id, false); renderSaved(); },
  'unsave-close': (d) => { setSaved(+d.id, false); closeSheet(); rerender(); toast('Removed from saved.'); },
  'save-close': (d) => { setSaved(+d.id, true); closeSheet(); rerender(); toast('Saved.'); },
  rec: (d, b) => toggleRec(+d.dog, d.rec, b),
  widen: () => { state.profile.radius = 50; state.profile.known.radius = true; buildQueue(); persist(); updateBadges(); rerender(); },
  'go-browse': () => { state.browse.tab = 'senior'; setView('browse'); },
  'edit-area': () => { quiz.step = 0; setView('quiz'); },
  qtap: (d) => quizTap(d.k, d.v),
  'b-tab': (d) => { state.browse.tab = d.t; renderBrowse(); },
  'b-shelter': (d) => { state.browse.shelter = +d.sid; renderBrowse(); window.scrollTo({ top: 0 }); },
  'b-back': () => { state.browse.shelter = null; renderBrowse(); },
  bset: (d) => { state.browse[d.k] = d.v; renderBrowse(); },
  f: (d) => {
    const f = state.fil, g = d.g, v = d.v;
    if (g === 'energy') setIn(f.energy, +v, f.energy.indexOf(+v) < 0);
    else if (g === 'sizes' || g === 'stages') setIn(f[g], v, f[g].indexOf(v) < 0);
    else if (g === 'care' || g === 'urg') f[g] = v;
    else f[g] = !f[g];
    renderBrowse();
  },
  'f-reset': () => { state.fil = { energy: [], apt: false, kids: false, cats: false, dogs: false, care: 'any', sizes: [], stages: [], urg: 'any' }; state.browse.unk = false; renderBrowse(); },
  'bar-add': () => { const used = draft.barriers.map((b) => b.type), t = BARRIER_TYPES.filter((x) => used.indexOf(x) < 0)[0] || 'Other'; draft.barriers.push(mkBar(t, 2, '')); renderEdBars(); },
  'bar-rm': (d) => { draft.barriers = draft.barriers.filter((b) => b.id !== d.bid); renderEdBars(); },
  'bar-suggest': () => {
    const add = suggestBarriers(tempDogFromForm()).filter((x) => !draft.barriers.some((b) => b.type === x.type));
    draft.barriers = draft.barriers.concat(add); renderEdBars(); toast(add.length ? 'Added ' + add.length + ' suggested reason' + (add.length === 1 ? '' : 's') + '. Edit them to be specific.' : 'Nothing new to suggest from this file.');
  },
  restart: () => { buildQueue(); renderDeck(); },
  'clear-shelter': () => { state.swipeSet = null; state.shelterFilter = null; buildQueue(); renderDeck(); },
  filter: (d) => { state.swipeSet = null; state.filter = d.f; buildQueue(); renderDeck(); },
  'swipe-these': () => { const l = state.browse.last || []; if (!l.length) return; state.swipeSet = { ids: l.map((d) => d.id) }; state.shelterFilter = null; buildQueue(); setView('deck'); },
  'back-browse': () => setView('browse'),
  'see-shelter': (d) => { state.swipeSet = null; state.shelterFilter = +d.sid; state.filter = 'all'; buildQueue(); setView('deck'); },
  /* shelter portal */
  gate: (d) => { state.gate = d.g; renderShelters(); },
  signout: () => { const was = cloud.on; if (was) dropSess(); state.auth = false; MY_SHELTER = 0; state.gate = 'signin'; state.editing = null; updateBadges(); $('app').classList.remove('wide'); renderShelters(); if (was) { cloud.sig = ''; pullSoon(true); } },
  forgot: () => { const em = ($('s-email') || {}).value || ''; if (!/^\S+@\S+\.\S+$/.test(em.trim())) { const x = $('code-err'); x.textContent = 'Type your email above first.'; x.hidden = false; return; } authRecover(em.trim()).catch(() => {}); state.gate = 'reset'; renderShelters(); },
  'legacy-up': () => { const L = state.legacy; if (!L) return; L.dogs.forEach((d) => { const old = d.id; assignId(d); d.sid = MY_SHELTER; (d.recs || []).forEach(() => {}); DOGS.push(d); }); state.legacy = null; buildQueue(); persist(); renderShelters(); toast('Uploading ' + L.dogs.length + ' dogs to Tailwise.'); },
  'legacy-drop': () => { state.legacy = null; persist(); renderShelters(); },
  's-tab': (d) => { state.sTab = d.t; renderShelters(); },
  'add-dog': () => openEditor('new'),
  edit: (d) => openEditor(+d.id),
  reconfirm: (d) => { const x = dogById(+d.id); if (x) { x.confirmed = nowStamp(); persist(); renderShelters(); toast(x.name + ' reconfirmed today.'); } },
  'reconfirm-all': () => { DOGS.filter((x) => x.sid === MY_SHELTER && isUrgent(x)).forEach((x) => { x.confirmed = nowStamp(); }); persist(); renderShelters(); toast('All urgent listings reconfirmed today.'); },
  hold: (d) => { const x = dogById(+d.id); if (x) { x.status = x.status === 'hold' ? 'available' : 'hold'; persist(); updateBadges(); renderShelters(); } },
  adopt: (d) => { state.confirming = +d.id; renderShelters(); },
  'adopt-no': () => { state.confirming = null; renderShelters(); },
  'adopt-kind': (d) => {
    const id = +d.id, x = dogById(id); if (!x) return;
    closeListing(id, d.kind);
    x.recs.forEach((r) => store.del('rec:' + r.id));
    DOGS.splice(DOGS.indexOf(x), 1); setSaved(id, false); state.confirming = null; persist(); buildQueue(); renderShelters(); toast(x.name + ' was closed as ' + d.kind + '. Add the follow-up in Outcomes.');
  },
  invite: (d) => { const q = state.inquiries.filter((x) => x.id === d.id)[0]; if (q) { q.status = 'invited'; persist(); updateBadges(); renderShelters(); toast('Invitation recorded. Open Saved to see what the adopter sees.'); } },
  handled: (d) => { const q = state.inquiries.filter((x) => x.id === d.id)[0]; if (q) { q.status = 'closed'; persist(); updateBadges(); renderShelters(); } },
  'copy-csv': () => copyText($('csv-text')),
  'wipe-ask': () => { state.wipe = true; renderShelters(); },
  'wipe-no': () => { state.wipe = false; renderShelters(); },
  'wipe-go': async () => { if (cloud.on) { try { await cloudDeleteShelter(); } catch (x) { toast('Could not delete: ' + x.message); return; } dropSess(); } const id = MY_SHELTER; DOGS.filter((d) => d.sid === id).forEach((d) => d.recs.forEach((r) => store.del('rec:' + r.id))); DOGS = DOGS.filter((d) => d.sid !== id); state.inquiries = state.inquiries.filter((q) => dogById(q.dogId)); state.saved = state.saved.filter((i) => dogById(i)); state.outcomes = state.outcomes.filter((o) => o.sid !== id); SHELTERS = SHELTERS.filter((s) => s.id !== id); MY_SHELTER = 0; state.auth = false; state.wipe = false; state.gate = 'signin'; if (cloud.on) { cloud.shelter = null; cloud.sig = ''; } state.editing = null; buildQueue(); persist(); updateBadges(); $('app').classList.remove('wide'); renderShelters(); toast('Shelter account and its dogs were deleted from this device.'); },
  /* editor */
  'ed-cancel': () => { state.editing = null; draft = null; renderShelters(); window.scrollTo({ top: 0 }); },
  'ed-photo-rm': (d, b) => { draftPhoto = ''; photoPending = false; $('e-thumb').hidden = true; b.hidden = true; },
  'rec-rm': (d) => { draft.recs = draft.recs.filter((r) => r.id !== d.rid); delete draftBlobs[d.rid]; removedRecs.push(d.rid); renderEdRecs(); },
  'rec-hist': (d) => {
    const r = draft.recs.filter((x) => x.id === d.rid)[0]; if (!r || !r.text) return;
    const ev = parseHistoryText(r.text); draft.hist = draft.hist.concat(ev); renderEdHist(); toast('Added ' + ev.length + ' line' + (ev.length === 1 ? '' : 's') + ' to history.');
  },
  'hist-add': () => {
    const text = $('h-text').value.trim(); if (!text) { toast('Write what happened first.'); return; }
    draft.hist.push({ id: uid(), date: parseDate($('h-date').value) || iso(TODAY), type: $('h-type').value, text }); $('h-text').value = ''; renderEdHist();
  },
  'hist-rm': (d) => { draft.hist = draft.hist.filter((h) => h.id !== d.hid); renderEdHist(); },
  'hist-paste': () => {
    const ev = parseHistoryText($('h-paste').value);
    if (!ev.length) { toast('No dated lines found. Start each line with a date like 2026-10-02.'); return; }
    draft.hist = draft.hist.concat(ev); $('h-paste').value = ''; renderEdHist(); toast('Added ' + ev.length + ' line' + (ev.length === 1 ? '' : 's') + ' to history.');
  },
  /* import */
  'imp-read': () => loadImport($('imp-text').value, 'Pasted rows'),
  'tpl-load': () => { const t = templateCSV(true); $('imp-text').value = t; loadImport(t, 'tailwise-template.csv'); },
  'tpl-copy': () => { const ta = document.createElement('textarea'); ta.value = templateCSV(true); ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); copyText(ta); setTimeout(() => ta.remove(), 400); },
  'tpl-dl': () => { try { const u = URL.createObjectURL(new Blob([templateCSV(true)], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = 'tailwise-dog-template.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast('If nothing downloaded, use Copy template instead.'); } catch (_) { toast('Downloads are blocked here. Use Copy template instead.'); } },
  'imp-clear': () => { state.imp = null; $('imp-text').value = ''; $('imp-err').hidden = true; renderImportOut(); },
  'imp-go': () => doImport()
};

document.addEventListener('click', (e) => {
  const fc = e.target.closest('#fchips .fchip');
  if (fc) { state.swipeSet = null; state.filter = fc.dataset.f; buildQueue(); renderDeck(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  e.preventDefault();
  const fn = H[b.dataset.act]; if (fn) fn(b.dataset, b);
});
document.addEventListener('submit', (e) => {
  const f = e.target; e.preventDefault();
  if (f.id === 'chat-form') chatSubmit();
  else if (f.id === 'inq-form') submitInquiry(f);
  else if (f.id === 'reg-form') registerShelter();
  else if (f.id === 'code-form') signInShelter();
  else if (f.id === 'pf-form') saveShelterProfile();
  else if (f.id === 'ed-form') saveEditor();
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'e-files') addFiles(t.files).then(() => { t.value = ''; });
  else if (t.id === 'e-photo') handlePhoto(t.files && t.files[0]);
  else if (t.id === 'imp-file') importFile(t.files && t.files[0]).then(() => { t.value = ''; });
  else if (t.id === 'e-urg') $('urg-wrap').hidden = !t.checked;
  else if (t.id === 'q-consent') { state.profile.consent = t.checked; persist(); }
  else if (t.id === 'f-unk') { state.browse.unk = t.checked; renderBrowse(); }
  else if (t.dataset && t.dataset.bsel) { state.browse[t.dataset.bsel] = t.value; renderBrowse(); }
  else if (t.dataset && t.dataset.bf && draft) {
    const row = t.closest('[data-bid]'), b = row && draft.barriers.filter((x) => x.id === row.dataset.bid)[0];
    if (b) { const f = t.dataset.bf; if (f === 'sev') b.sev = +t.value; else if (f === 'type') { if (!b.fix || b.fix === FIXES[b.type]) b.fix = FIXES[t.value] || ''; b.type = t.value; renderEdBars(); } else b[f] = t.value; }
  }
  else if (t.dataset && t.dataset.of) {
    const o = state.outcomes.filter((x) => x.id === t.dataset.oid)[0];
    if (o) { o[t.dataset.of] = t.dataset.of === 'days' ? (t.value === '' ? '' : Math.max(0, Math.round(+t.value))) : t.value; if (t.dataset.of === 'status' && t.value !== 'returned') { o.reason = ''; o.days = ''; } persist(); renderShelters(); }
  }
  else if (t.dataset && t.dataset.map !== undefined && state.imp) { state.imp.map[+t.dataset.map] = t.value; renderImportOut(); }
  else if (t.dataset && t.dataset.rf && draft) { const row = t.closest('[data-rid]'), r = row && draft.recs.filter((x) => x.id === row.dataset.rid)[0]; if (r) r[t.dataset.rf] = t.dataset.rf === 'date' ? (parseDate(t.value) || r.date) : t.value; }
});
document.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'e-w' || id === 'e-age') updateStagePrev(); else if (id === 'e-cond' || id === 'e-meds') updateCarePrev();
  else if (id === 'zip') {
    const v = e.target.value.replace(/\D/g, '').slice(0, 5); if (v !== e.target.value) e.target.value = v; quiz.zipDraft = v;
    if (v.length === 5 && zipPoint(v)) { state.profile.zip = v; state.profile.known.zip = true; $('qerr').hidden = true; persist(); updateBadges(); } else delete state.profile.known.zip;
  }
});
['dragover', 'dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => {
  const z = e.target.closest && e.target.closest('.drop'); if (!z) return;
  e.preventDefault(); z.classList.toggle('over', ev === 'dragover');
  if (ev === 'drop') { const fs = e.dataTransfer && e.dataTransfer.files; if (!fs || !fs.length) return; if (z.id === 'drop') addFiles(fs); else if (z.id === 'imp-drop') importFile(fs[0]); }
}));

$('qnext').onclick = quizNext; $('qback').onclick = quizBack; $('qskip').onclick = () => goMatches();
$('edit').onclick = () => { quiz.step = 0; setView('quiz'); };
$('w-start').onclick = () => { quiz.step = 0; quiz.zipDraft = null; setView('quiz'); };
$('w-continue').onclick = () => setView('deck');
$('w-browse').onclick = () => setView('browse');
$('w-shelter').onclick = () => setView('shelters');
$('tab-find').onclick = () => setView(state.profile.done ? 'deck' : 'quiz');
$('tab-browse').onclick = () => setView('browse');
$('tab-why').onclick = () => setView('why');
$('tab-saved').onclick = () => setView('saved');
$('tab-shelters').onclick = () => setView('shelters');
$('btn-pass').onclick = () => fling('pass');
$('btn-save').onclick = () => fling('save');
$('btn-star').onclick = () => fling('star');
$('btn-undo').onclick = () => undoSwipe();
$('sheet-bg').onclick = closeSheet; $('sheet-x').onclick = closeSheet;
document.addEventListener('keydown', (e) => {
  if (e.target && e.target.id === 'chat-in' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); chatSubmit(); return; }
  if (e.key === 'Escape' && !$('sheet').hidden) { closeSheet(); return; }
  if (state.view !== 'deck' || !$('sheet').hidden) return;
  const t = e.target; if (t && t.closest && t.closest('summary, input, textarea, select')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); fling('save'); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); fling('pass'); }
  if (e.key === 'ArrowUp') { e.preventDefault(); fling('star'); }
});

/* ---------- start ---------- */
DOGS = freshDogs(); buildQueue(); updateBadges(); renderQuiz(); setView('welcome');
store.get('app').then((s) => {
  if (!s) return;
  const sp = s.profile || {}; Object.assign(state.profile, sp); state.profile.known = sp.known || {}; state.profile.notes = Array.isArray(sp.notes) ? sp.notes : [];
  if (s.v === 3) {
    SHELTERS = Array.isArray(s.shelters) ? s.shelters : []; DOGS = (s.dogs || []).map(ensureBarriers);
    state.saved = s.saved || []; state.inquiries = s.inquiries || []; state.outcomes = s.outcomes || []; state.seen = s.seen || {};
  } else if (sp.zip === '12345') { state.profile.zip = ''; delete state.profile.known.zip; } /* older builds held sample dogs and a sample ZIP; both are dropped */
  migrateProfile(); buildQueue(); updateBadges();
  if (state.view === 'quiz' && state.profile.done && state.profile.known.zip && quiz.step === 0 && quiz.zipDraft == null) setView('deck'); else rerender();
}).catch(() => {}).then(() => cloudInit()).catch(() => {});
