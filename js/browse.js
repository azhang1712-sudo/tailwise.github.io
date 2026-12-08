'use strict';

/* ---------- barriers: the specific reasons a dog is still waiting ---------- */
const SEV = { 1: 'Minor', 2: 'Moderate', 3: 'Major' };
const FIXES = {
  'Age': 'Lead with the dog\'s story and routine, and offer a senior discount or sponsored fee.',
  'Medical condition': 'Say plainly what the condition is, what it costs, and that it is managed. Attach the vet summary.',
  'Medical cost': 'Offer a medication sponsor or a first-month care fund.',
  'Behavior with dogs': 'Recommend a single-dog home and describe exactly what the dog does around other dogs.',
  'Behavior with cats': 'Recommend a home without cats and record how the dog reacted in a cat test.',
  'Behavior with kids': 'Recommend an adult-only or older-kids home and record how the dog reacts to children.',
  'Separation anxiety': 'Recommend a home where someone is around most of the day and share what has helped.',
  'Leash or reactivity': 'Share a trainer\'s notes and offer a behavior consult after adoption.',
  'Breed or size restrictions': 'Name the dog\'s real weight and temperament, and look for foster-to-adopt homes outside weight-capped rentals.',
  'Long shelter stay': 'Refresh the photos and story, feature the dog on social, and ask a rescue to pull.',
  'No photo or thin story': 'Add a clear photo and a short story in the dog\'s voice.',
  'Needs a yard or space': 'Search homes with a yard and ask foster networks with space.',
  'Mobility or stairs': 'Mention ramps and ground-floor homes, and share the vet\'s mobility notes.',
  'Adoption fee': 'Sponsor or waive the fee.',
  'Other': ''
};
const mkBar = (type, sev, detail) => ({ id: uid(), type, sev, detail: detail || '', fix: FIXES[type] || '' });
function suggestBarriers(d) {
  const o = [], st = stage(d), n = daysIn(d), m = d.med || { cond: [], meds: [] };
  if (isSenior(d)) o.push(mkBar('Age', st.label === 'Geriatric' ? 3 : 2, st.label + ', ' + ageText(d.age) + '. ' + st.note + '.'));
  if (m.cond && m.cond.length) o.push(mkBar('Medical condition', Math.min(3, 1 + careLevel(d)), m.cond.slice(0, 3).join('; ') + '.'));
  if (m.monthly != null && m.monthly >= 60) o.push(mkBar('Medical cost', m.monthly >= 80 ? 3 : 2, 'About $' + m.monthly + ' a month in care (estimate).'));
  if (n >= 45) o.push(mkBar('Long shelter stay', n >= 90 ? 3 : 2, n + ' days at the shelter.'));
  if (d.kids === false) o.push(mkBar('Behavior with kids', 2, 'Does better without children.'));
  if (d.cats === false) o.push(mkBar('Behavior with cats', 2, 'Does better without cats.'));
  if (d.dogs === false) o.push(mkBar('Behavior with dogs', 2, 'Does better as the only dog.'));
  if (d.apt === false) o.push(mkBar('Needs a yard or space', 2, 'Needs more room than an apartment.'));
  if (mobilityNeeds(d)) o.push(mkBar('Mobility or stairs', 1, 'Joint or back issues. Stairs may be hard.'));
  if (d.w >= 70) o.push(mkBar('Breed or size restrictions', 1, d.w + ' lb. Many rentals cap dog weight.'));
  if (!d.photo && (!d.bio || /still writing/.test(d.bio))) o.push(mkBar('No photo or thin story', 1, 'No photo and no story yet.'));
  return o;
}
const barrierMap = (d) => { const m = {}; (d.barriers || []).forEach((b) => { const s = bslug(b.type); m[s] = Math.max(m[s] || 0, b.sev); }); return m; };
function withBarriers(d) {
  d.barriers = suggestBarriers(d); d.reviewed = false; const n = daysIn(d);
  d.listing = { views: Math.round(n * 3.2 + 10), apps: Math.floor(n / 25), declined: 0, note: '' }; return d;
}
function ensureBarriers(d) {
  if (!Array.isArray(d.barriers)) { d.barriers = suggestBarriers(d); d.reviewed = false; }
  if (!d.listing) d.listing = { views: '', apps: '', declined: '', note: '' };
  return d;
}
const freshDogs = () => [];
function barriersHTML(d) {
  if (!d.barriers || !d.barriers.length) return '';
  return '<div class="sec"><h4>Why ' + esc(d.name) + ' is still waiting</h4><p class="help">Shelters record the specific reasons so people can see what would help.</p><div class="list">' +
    d.barriers.slice().sort((a, b) => b.sev - a.sev).map((b) => '<div class="brow"><div class="row-head"><b>' + esc(b.type) + '</b><span class="sev s' + b.sev + '"><b>' + SEV[b.sev] + '</b></span></div>' + (b.detail ? '<span>' + esc(b.detail) + '</span>' : '') + (b.fix ? '<span class="help"><b>What would help:</b> ' + esc(b.fix) + '</span>' : '') + '</div>').join('') + '</div></div>';
}

/* ---------- dog rows (Browse and lists) ---------- */
function dogRowHTML(d) {
  const n = dLeft(d), urg = n !== null && n >= 0, sh = shelter(d.sid), inq = inqFor(d.id), hasP = Object.keys(state.profile.known).length > 0;
  const topB = (d.barriers || []).slice().sort((a, b) => b.sev - a.sev).slice(0, 3).map((b) => b.type);
  return '<article class="row dog' + (urg ? ' urgent' : '') + '"><div class="drow"><div class="thumb2" style="--h:' + d.h + (d.photo ? ";background-image:url('" + d.photo + "')" : '') + '">' + (d.photo ? '' : PAW) + '</div><div class="mid">' +
    '<div class="row-head"><h3>' + esc(d.name) + '</h3><span class="facts">' + ageText(d.age) + ' · ' + d.w + ' lb' + (hasP ? ' · ' + score(d).score + '% fit' : '') + '</span></div>' +
    '<span class="where">' + esc(sh.name) + ' · ' + distTxt(sh) + '</span>' +
    '<div class="traits"><span class="stage">' + esc(stage(d).label) + '</span>' + (urg ? '<span class="pill inline">Urgent · ' + leftText(n) + '</span>' : '') + (d.status === 'hold' ? '<span class="chip warn">On hold</span>' : '') + '<span class="chip plain">' + esc(careLabel(careLevel(d))) + '</span></div>' +
    '<p class="help">' + esc(d.bio.length > 110 ? d.bio.slice(0, 107) + '...' : d.bio) + '</p>' +
    (topB.length ? '<p class="waits"><b>Why waiting:</b> ' + esc(topB.join(', ')) + ' · ' + daysIn(d) + ' days here</p>' : '') + '</div></div>' +
    '<div class="row-actions"><button class="btn small ghost" data-act="profile" data-id="' + d.id + '">Show profile</button>' +
    (inq ? '<span class="chip">' + (inq.status === 'invited' ? 'Invited to meet' : 'Interest sent') + '</span>' : '<button class="btn small" data-act="inquire" data-id="' + d.id + '">Want to adopt</button>') +
    '<button class="btn small ghost" data-act="share" data-id="' + d.id + '">Share profile</button></div></article>';
}
const rankDogs = (list) => list.map((d) => ({ d, score: score(d).score })).sort((a, b) => rankKey(b) - rankKey(a)).map((x) => x.d);
const emptyBox = (h, p, btn) => '<div class="panel empty"><h3>' + h + '</h3><p>' + p + '</p>' + (btn || '') + '</div>';

/* ---------- Browse: by shelter, by filter, seniors and urgent ---------- */
const chipF = (g, v, label, on) => '<button type="button" class="opt sm" data-act="f" data-g="' + g + '" data-v="' + v + '" data-fk="' + g + '-' + v + '" aria-pressed="' + !!on + '">' + esc(label) + '</button>';
const chipB = (k, v, label, on) => '<button type="button" class="opt sm" data-act="bset" data-k="' + k + '" data-v="' + v + '" data-fk="' + k + '-' + v + '" aria-pressed="' + !!on + '">' + esc(label) + '</button>';
const fgroup = (label, inner) => '<fieldset class="fgroup"><legend>' + esc(label) + '</legend><div class="chips">' + inner + '</div></fieldset>';
function renderBrowse() {
  const el = $('browse'), B = state.browse, p = state.profile, a = document.activeElement, fk = a && a.dataset && a.dataset.fk;
  const tabs = [['shelter', 'By shelter'], ['filter', 'By filter'], ['senior', 'Seniors and urgent']];
  const head = '<div class="panel tight"><div class="row-head"><h2>Browse dogs</h2><button class="linkbtn" data-act="edit-area">Change area</button></div><p class="help">Within ' + p.radius + ' miles of ZIP ' + esc(p.zip) + '.</p></div>' +
    '<div class="subtabs" role="tablist">' + tabs.map((t) => '<button class="subtab" data-act="b-tab" data-t="' + t[0] + '" aria-current="' + (B.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>';
  el.innerHTML = head + (B.tab === 'shelter' ? shelterTab() : B.tab === 'filter' ? filterTab() : seniorTab());
  if (fk) { const n = el.querySelector('[data-fk="' + fk + '"]'); if (n) n.focus({ preventScroll: true }); }
}
function shelterTab() {
  const B = state.browse, inRange = SHELTERS.filter(near).map((s) => ({ s, d: dist(s) })).sort((a, b) => a.d - b.d);
  const sel = B.shelter && inRange.filter((x) => x.s.id === B.shelter)[0];
  if (sel) {
    const dogs = rankDogs(activeDogs().filter((d) => d.sid === sel.s.id)); state.browse.last = dogs;
    return '<div class="row-head"><button class="linkbtn" data-act="b-back">&larr; All shelters</button>' + (dogs.length ? '<button class="btn small" data-act="swipe-these">Swipe their dogs</button>' : '') + '</div>' +
      '<div class="panel tight"><h3>' + esc(sel.s.name) + '</h3><p class="help">' + esc(sel.s.kind) + ' · ' + sel.d + ' mi · ' + dogs.length + ' dogs listed</p></div>' +
      (dogs.length ? '<div class="cols">' + dogs.map(dogRowHTML).join('') + '</div>' : emptyBox('No dogs listed here right now.', 'Check back soon.'));
  }
  if (!inRange.length) return emptyBox('No shelters in range.', 'Try a wider radius.', '<button class="btn" data-act="widen">Search 50 miles</button>');
  return '<div class="cols">' + inRange.map((x) => {
    const dogs = activeDogs().filter((d) => d.sid === x.s.id), urg = dogs.filter(isUrgent).length, sen = dogs.filter(isSenior).length;
    return '<div class="row' + (urg ? ' urgent' : '') + '"><div class="row-head"><h3>' + esc(x.s.name) + '</h3><span class="facts">' + x.d + ' mi</span></div>' +
      '<span class="help">' + esc(x.s.kind) + ' · ' + dogs.length + ' dogs · ' + sen + ' senior' + (urg ? ' · ' + urg + ' on the euthanasia list' : '') + '</span>' +
      '<div class="row-actions"><button class="btn small" data-act="b-shelter" data-sid="' + x.s.id + '">See their dogs</button><button class="btn small ghost" data-act="see-shelter" data-sid="' + x.s.id + '">Swipe their dogs</button></div></div>';
  }).join('') + '</div>';
}
function passesFilters(d) {
  const f = state.fil, unk = state.browse.unk, need = (field, on) => !on || d[field] === true || (unk && d[field] == null);
  if (f.energy.length && f.energy.indexOf(d.energy) < 0) return false;
  if (!need('apt', f.apt) || !need('kids', f.kids) || !need('cats', f.cats) || !need('dogs', f.dogs)) return false;
  if (f.care !== 'any' && careLevel(d) > +f.care) return false;
  if (f.sizes.length && f.sizes.indexOf(band(d.w).name) < 0) return false;
  if (f.stages.length) { const l = stage(d).label, key = l === 'Senior' ? 'senior' : l === 'Geriatric' ? 'geriatric' : 'adult'; if (f.stages.indexOf(key) < 0) return false; }
  if (f.urg === 'urgent' && !isUrgent(d)) return false;
  if (f.urg === 'not' && isUrgent(d)) return false;
  return true;
}
const daysKey = (d) => (isUrgent(d) ? dLeft(d) : 9999);
function filterTab() {
  const f = state.fil, B = state.browse, on = (arr, v) => arr.indexOf(v) > -1;
  const list = activeDogs().filter((d) => { const s = shelter(d.sid); return s && near(s); }).filter(passesFilters);
  if (B.fSort === 'days') list.sort((a, b) => daysKey(a) - daysKey(b) || b.age - a.age); else if (B.fSort === 'wait') list.sort((a, b) => daysIn(b) - daysIn(a)); else { const r = rankDogs(list); list.length = 0; r.forEach((x) => list.push(x)); }
  state.browse.last = list;
  const active = f.energy.length + f.sizes.length + f.stages.length + [f.apt, f.kids, f.cats, f.dogs].filter(Boolean).length + (f.care !== 'any' ? 1 : 0) + (f.urg !== 'any' ? 1 : 0);
  const controls = '<div class="panel"><div class="fgrid">' +
    fgroup('Daily living', [[1, 'Couch and short walks'], [2, 'Daily walks'], [3, 'Hikes and runs']].map((x) => chipF('energy', x[0], x[1], on(f.energy, x[0]))).join('') + chipF('apt', 1, 'Fine in an apartment', f.apt)) +
    fgroup('Family and pets', chipF('kids', 1, 'Good with kids', f.kids) + chipF('cats', 1, 'Good with cats', f.cats) + chipF('dogs', 1, 'Good with other dogs', f.dogs)) +
    fgroup('Medical care', [['any', 'Any'], ['0', 'No ongoing care'], ['1', 'Up to routine meds']].map((x) => chipF('care', x[0], x[1], f.care === x[0])).join('')) +
    fgroup('Size', ['small', 'medium', 'large', 'giant'].map((v) => chipF('sizes', v, cap1(v), on(f.sizes, v))).join('')) +
    fgroup('Life stage', [['adult', 'Adult'], ['senior', 'Senior'], ['geriatric', 'Geriatric']].map((x) => chipF('stages', x[0], x[1], on(f.stages, x[0]))).join('')) +
    fgroup('Urgency', [['any', 'Any'], ['urgent', 'On the euthanasia list'], ['not', 'Not urgent']].map((x) => chipF('urg', x[0], x[1], f.urg === x[0])).join('')) +
    '</div><label class="consent" style="align-items:center"><input type="checkbox" id="f-unk" data-fk="unk"' + (B.unk ? ' checked' : '') + '><span>Also show dogs the shelter has not assessed yet for the traits I picked. Unknown is not the same as no.</span></label></div>';
  return controls + '<div class="resultbar"><span><b>' + list.length + '</b> dog' + (list.length === 1 ? '' : 's') + (active ? ' match' : '') + '</span><span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' + (list.length ? '<button class="btn small" data-act="swipe-these">Swipe these ' + list.length + '</button>' : '') + '<label class="sr" for="f-sort">Sort</label>' +
    '<select id="f-sort" data-bsel="fSort" data-fk="fsort" style="width:auto">' + [['fit', 'Best fit'], ['days', 'Fewest days left'], ['wait', 'Waiting longest']].map((x) => '<option value="' + x[0] + '"' + (B.fSort === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' +
    (active ? '<button class="linkbtn" data-act="f-reset">Clear filters</button>' : '') + '</span></div>' +
    (list.length ? '<div class="cols">' + list.map(dogRowHTML).join('') + '</div>' : emptyBox('No dogs match those filters.', 'Loosen a filter, or include dogs that have not been assessed yet.', '<button class="btn" data-act="f-reset">Clear filters</button>'));
}
function seniorTab() {
  const B = state.browse, mode = B.sMode;
  let list = baseListAll().filter((d) => {
    if (mode === 'senior' && !isSenior(d)) return false;
    if (mode === 'urgent' && !isUrgent(d)) return false;
    if (mode === 'both' && !(isSenior(d) && isUrgent(d))) return false;
    if (d.age < +B.sAge) return false;
    if (mode !== 'senior' && B.sWin !== 'any' && !(isUrgent(d) && dLeft(d) <= +B.sWin)) return false;
    return true;
  });
  const sorts = { urgent: (a, b) => daysKey(a) - daysKey(b) || b.age - a.age, oldest: (a, b) => b.age - a.age, wait: (a, b) => daysIn(b) - daysIn(a) };
  if (B.sSort === 'fit') list = rankDogs(list); else list.sort(sorts[B.sSort] || sorts.urgent);
  state.browse.last = list;
  const nUrg = list.filter(isUrgent).length;
  const ctl = '<div class="panel">' +
    fgroup('Show', [['senior', 'Senior dogs'], ['urgent', 'On the euthanasia list'], ['both', 'Senior and on the list']].map((x) => chipB('sMode', x[0], x[1], mode === x[0])).join('')) +
    (mode !== 'senior' ? fgroup('Days left', [['any', 'Any'], ['7', 'Within 7 days'], ['3', 'Within 3 days']].map((x) => chipB('sWin', x[0], x[1], B.sWin === x[0])).join('')) : '') +
    '<div style="display:grid;gap:12px"><div><label class="lab" for="s-age">Minimum age</label><select id="s-age" data-bsel="sAge" data-fk="sage">' + [['0', 'Any age'], ['8', '8 years and up'], ['10', '10 years and up'], ['12', '12 years and up'], ['14', '14 years and up']].map((x) => '<option value="' + x[0] + '"' + (B.sAge === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
    '<div><label class="lab" for="s-sort">Sort by</label><select id="s-sort" data-bsel="sSort" data-fk="ssort">' + [['urgent', 'Fewest days left'], ['oldest', 'Oldest first'], ['wait', 'Waiting longest'], ['fit', 'Best fit']].map((x) => '<option value="' + x[0] + '"' + (B.sSort === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div></div>' +
    '<p class="help">Senior starts at a different age for each size: 6 for giant dogs, 10 for small ones. Life stage uses weight-based cutoffs.</p></div>';
  return ctl + '<div class="resultbar"><span><b>' + list.length + '</b> dog' + (list.length === 1 ? '' : 's') + (nUrg ? ' · ' + nUrg + ' on the euthanasia list' : '') + '</span>' + '<span style="display:flex;gap:8px;flex-wrap:wrap">' + (list.length ? '<button class="btn small" data-act="swipe-these">Swipe these ' + list.length + '</button>' : '') + (nUrg ? '<button class="btn small ghost" data-act="share-all">Copy a post for the urgent dogs</button>' : '') + '</span>' + '</div>' +
    (list.length ? '<div class="cols">' + list.map(dogRowHTML).join('') + '</div>' : emptyBox('No dogs match.', 'Try a wider radius, a lower minimum age, or a different list.', '<button class="btn" data-act="widen">Search 50 miles</button>'));
}
