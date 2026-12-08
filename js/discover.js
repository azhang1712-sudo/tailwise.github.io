'use strict';

/* ---------- Discover: swipe deck ---------- */
function cardHTML(it) {
  const d = it.d, st = stage(d), sh = shelter(d.sid), n = dLeft(d);
  const badges = (n !== null ? '<span class="pill">Urgent · ' + leftText(n) + '</span>' : '') + (d.fee ? '<span class="pill fee">Adoption fee sponsored</span>' : '') +
    '<span class="score">' + it.score + '% fit</span><span class="stamp save" id="stamp-save">SAVE</span><span class="stamp pass" id="stamp-pass">PASS</span>' +
    '<div class="photo-cap"><h3>' + esc(d.name) + '</h3><span>' + ageText(d.age) + ' · ' + d.w + ' lb · ' + esc(d.mix) + '</span></div>';
  return '<article class="card" id="card" style="--h:' + d.h + '" tabindex="0" aria-label="' + esc(d.name) + ', ' + st.label + '">' + photoHTML(d, badges) +
    '<div class="body">' +
    '<span class="where">' + esc(sh.name) + ' · ' + it.dist + ' mi away</span>' +
    '<span class="stage">' + esc(stageText(d)) + '</span>' +
    '<div class="traits">' + traitsOf(d).map((t) => '<span class="trait">' + esc(t) + '</span>').join('') + '</div>' +
    '<p class="bio"><small>In my words</small>' + esc(d.bio) + '</p>' +
    '<div><span class="eyebrow">Health at a glance</span><div class="traits">' + medChips(d) + '</div></div>' +
    urgentBox(d) +
    '<div class="fit">' + (it.good.length ? '<span><b>Why you match:</b> ' + it.good.join(', ') + '.</span>' : '') +
    (it.heads.length ? '<span class="heads"><b>Heads up:</b> ' + it.heads.join('; ') + '.</span>' : '') + '</div>' +
    '<button class="btn ghost small" data-act="profile" data-id="' + d.id + '">Full profile, records and history</button>' +
    '</div></article>';
}

function renderDeck() {
  const q = state.queue, n = q.length, sh = state.shelterFilter ? shelter(state.shelterFilter) : null;
  const ss = state.swipeSet;
  $('filter-note').innerHTML = ss ? 'Swiping your Browse results (' + ss.ids.length + ') · <button class="linkbtn" data-act="back-browse">Back to Browse</button> ·' : sh ? esc(sh.name) + ' only · <button class="linkbtn" data-act="clear-shelter">Show all</button> ·' : '';
  document.querySelectorAll('#fchips .fchip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === state.filter ? 'true' : 'false'));
  const hint = $('hint'), wrap = $('stagewrap');
  $('btn-undo').disabled = !state.undo.length;
  wrap.classList.toggle('has-next', state.idx + 1 < n);
  const hideBar = (on) => { $('actions').hidden = on; hint.hidden = on; document.querySelector('#deck .labels').hidden = on; };
  if (n === 0) {
    const wide = state.profile.radius < 50;
    $('stage').innerHTML = '<div class="panel empty"><h3>' + (state.filter !== 'all' ? 'No ' + (state.filter === 'urgent' ? 'urgent' : 'senior') + ' dogs in range.' : 'No dogs within ' + state.profile.radius + ' miles.') + '</h3><p>Try a wider radius' + (state.filter !== 'all' ? ', all dogs,' : '') + ' or change your answers.</p>' +
      '<div class="row-actions" style="justify-content:center">' + (state.filter !== 'all' ? '<button class="btn" data-act="filter" data-f="all">Show all dogs</button>' : '') + (wide ? '<button class="btn' + (state.filter !== 'all' ? ' ghost' : '') + '" data-act="widen">Search 50 miles</button>' : '') + '</div></div>';
    hideBar(true); $('progress').textContent = '0 dogs in range'; return;
  }
  if (state.idx >= n) {
    $('stage').innerHTML = '<div class="panel empty"><h3>That was every dog nearby.</h3><p>You saved ' + state.saved.length + '. New dogs appear as shelters add them.</p>' +
      '<div class="row-actions" style="justify-content:center"><button class="btn" data-act="view" data-v="saved">See saved dogs</button><button class="btn ghost" data-act="restart">Start over</button></div></div>';
    hideBar(true); $('progress').textContent = 'All ' + n + ' seen'; return;
  }
  hideBar(false);
  $('progress').textContent = 'Dog ' + (state.idx + 1) + ' of ' + n + ' · within ' + state.profile.radius + ' mi';
  $('stage').innerHTML = cardHTML(q[state.idx]);
  attachDrag($('card'));
}

let busy = false;
function decide(dir) {
  const it = state.queue[state.idx]; busy = false;
  if (!it) return;
  const id = it.d.id; let added = false;
  if (dir !== 'pass' && state.saved.indexOf(id) < 0) { state.saved.push(id); added = true; }
  state.undo.push({ id, added }); state.idx++;
  persist(); updateBadges(); renderDeck();
  if (dir === 'star') openInquiry(id);
  else if (dir === 'save') {
    const n = dLeft(it.d);
    toast(n !== null && n >= 0 ? 'Saved ' + it.d.name + '. Only ' + leftText(n).toLowerCase() + ', so send interest soon.' : 'Saved ' + it.d.name + '.');
  }
}
function fling(dir) {
  if (busy) return; const c = $('card'); if (!c) return; busy = true;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { decide(dir); return; }
  c.style.transition = 'transform .25s ease, opacity .25s ease';
  c.style.transform = dir === 'star' ? 'translateY(-420px) scale(.9)' : 'translateX(' + (dir === 'save' ? 520 : -520) + 'px) rotate(' + (dir === 'save' ? 18 : -18) + 'deg)';
  c.style.opacity = '0';
  setTimeout(() => decide(dir), 230);
}
function undoSwipe() {
  if (busy || !state.undo.length) return;
  const u = state.undo.pop(); state.idx = Math.max(0, state.idx - 1);
  if (u.added) { const i = state.saved.indexOf(u.id); if (i > -1) state.saved.splice(i, 1); }
  persist(); updateBadges(); renderDeck();
}
function attachDrag(c) {
  let sx = 0, dx = 0, on = false;
  c.addEventListener('pointerdown', (e) => {
    if (busy || e.target.closest('summary, button, details, a')) return;
    on = true; sx = e.clientX; dx = 0; c.classList.add('dragging'); c.style.transition = 'none';
    try { c.setPointerCapture(e.pointerId); } catch (_) {}
  });
  c.addEventListener('pointermove', (e) => {
    if (!on) return; dx = e.clientX - sx;
    c.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 22) + 'deg)';
    const a = Math.min(1, Math.abs(dx) / 110);
    $('stamp-save').style.opacity = dx > 0 ? a : 0; $('stamp-pass').style.opacity = dx < 0 ? a : 0;
  });
  function end() {
    if (!on) return; on = false; c.classList.remove('dragging');
    if (dx > 110) fling('save'); else if (dx < -110) fling('pass');
    else { c.style.transition = 'transform .2s ease'; c.style.transform = ''; $('stamp-save').style.opacity = 0; $('stamp-pass').style.opacity = 0; }
  }
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}

function updateBadges() {
  const sc = $('count'); sc.textContent = state.saved.length; sc.hidden = !state.saved.length;
  const un = baseListAll().filter(isUrgent).length; const uc = $('ucount'); uc.textContent = un; uc.hidden = !un;
  const nq = state.auth ? myInquiries().filter((q) => q.status === 'new').length : 0; const ic = $('icount'); ic.textContent = nq; ic.hidden = !nq;
}
function baseListAll() { return activeDogs().filter((d) => { const s = shelter(d.sid); return s && near(s); }); }
const myInquiries = () => state.inquiries.filter((q) => { const d = dogById(q.dogId); return d && d.sid === MY_SHELTER; }).sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || (a.date < b.date ? 1 : -1));

/* ---------- Saved ---------- */
function renderSaved() {
  const el = $('saved');
  const dogs = state.saved.map(dogById).filter(Boolean);
  if (!dogs.length) { el.innerHTML = '<div class="panel empty"><h3>No saved dogs yet.</h3><p>Tap the heart or swipe right on a dog to keep them here. Dogs with the fewest days left are worth a look first.</p><button class="btn" data-act="go-browse">Browse dogs</button></div>'; return; }
  dogs.sort((a, b) => (dLeft(a) == null ? 9999 : dLeft(a)) - (dLeft(b) == null ? 9999 : dLeft(b)));
  el.innerHTML = dogs.map((d) => {
    const sh = shelter(d.sid), r = score(d), inq = inqFor(d.id), n = dLeft(d);
    const status = inq ? (inq.status === 'invited' ? '<span class="chip">Invited to meet</span>' : '<span class="chip">Interest sent ' + esc(fmtDate(inq.date)) + '</span>') : '';
    return '<div class="row' + (n !== null && n >= 0 ? ' urgent' : '') + '"><div class="row-head"><h3>' + esc(d.name) + '</h3><span class="facts">' + d.w + ' lb · ' + ageText(d.age) + ' · ' + r.score + '% fit</span></div>' +
      '<span class="stage">' + esc(stageText(d)) + '</span>' +
      '<span class="where">' + esc(sh.name) + ' · ' + (distTxt(sh) ? distTxt(sh) + ' away' : '') + '</span>' +
      (n !== null ? (n >= 0 ? '<span class="pill inline">Urgent · ' + leftText(n) + '</span>' : '<span class="chip warn">Listed date has passed. Ask the shelter.</span>') : '') +
      (d.status === 'hold' ? '<span class="chip warn">On hold, adoption pending</span>' : '') + status +
      '<p class="bio">' + esc(d.bio) + '</p>' +
      (inq && inq.status === 'invited' ? '<p class="note">' + esc(sh.name) + ' invited you to meet ' + esc(d.name) + '. Open the profile for next steps.</p>' : '') +
      '<div class="row-actions">' + '<button class="btn small ghost" data-act="profile" data-id="' + d.id + '">Show profile</button>' + (inq ? '' : '<button class="btn small" data-act="inquire" data-id="' + d.id + '">Want to adopt</button>') +
      '<button class="btn small ghost" data-act="share" data-id="' + d.id + '">Share profile</button><button class="btn small ghost" data-act="unsave" data-id="' + d.id + '">Remove</button></div></div>';
  }).join('');
}
