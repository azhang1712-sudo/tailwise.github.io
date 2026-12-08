'use strict';

/* ---------- dog logic ---------- */
const shelter = (id) => SHELTERS.filter((s) => s.id === id)[0] || { id, name: 'A shelter no longer listed', kind: '', zip: '', lat: null, lon: null };
const dogById = (id) => DOGS.filter((x) => x.id === id)[0];
const dist = (s) => { const a = zipPoint(state.profile.zip); if (!a || s.lat == null) return null; return Math.max(1, Math.round(milesBetween(a, [s.lat, s.lon]))); };
const near = (s) => { const x = dist(s); return x !== null && x <= state.profile.radius; };
const distTxt = (s) => { const x = dist(s); return x === null ? '' : x + ' mi'; };
const dLeft = (d) => (d.deadline ? daysFrom(d.deadline) : null);
const isUrgent = (d) => { const n = dLeft(d); return n !== null && n >= 0; };
const isExpired = (d) => { const n = dLeft(d); return n !== null && n < 0; };
const daysIn = (d) => Math.max(0, -(daysFrom(d.intake) || 0));
const leftText = (n) => (n <= 0 ? 'Last day' : n === 1 ? '1 day left' : n + ' days left');

function band(w) {
  if (w < 20) return { name: 'small', sen: 10, ger: 13 };
  if (w <= 50) return { name: 'medium', sen: 8, ger: 12 };
  if (w <= 90) return { name: 'large', sen: 7, ger: 10 };
  return { name: 'giant', sen: 6, ger: 8 };
}
function stage(d) {
  const b = band(d.w);
  if (d.age < 1) return { label: 'Puppy', note: '' };
  if (d.age >= b.ger) return { label: 'Geriatric', note: 'Geriatric starts at ' + b.ger + '+ for a ' + b.name + ' dog' };
  if (d.age >= b.sen) return { label: 'Senior', note: 'Senior starts at ' + b.sen + '+ for a ' + b.name + ' dog' };
  if (d.age < 3) return { label: 'Young adult', note: '' };
  return { label: 'Adult', note: '' };
}
const stageText = (d) => { const s = stage(d); return s.label + (s.note ? ' · ' + s.note : ''); };
const isSenior = (d) => { const l = stage(d).label; return l === 'Senior' || l === 'Geriatric'; };
const energyLabel = (e) => (e === 1 ? 'Low energy' : e === 2 ? 'Medium energy' : 'High energy');
const ageText = (a) => (a < 1 ? Math.max(1, Math.round(a * 12)) + ' mo' : (Math.round(a * 2) / 2) + ' yrs');

function careLevel(d) {
  const c = d.med.cond.length, m = d.med.meds.length;
  if (m >= 2 || c + m >= 4) return 2;
  return c + m > 0 ? 1 : 0;
}
const careLabel = (n) => (n === 0 ? 'No ongoing care' : n === 1 ? 'Some ongoing care' : 'Ongoing medical care');
const alteredLabel = (d) => (d.med.alt === 'Yes' ? (d.sex === 'F' ? 'Spayed' : d.sex === 'M' ? 'Neutered' : 'Spayed or neutered') : d.med.alt === 'No' ? 'Not yet altered' : '');
function medChips(d) {
  const out = [], m = d.med;
  out.push('<span class="mchip care">' + esc(careLabel(careLevel(d))) + '</span>');
  out.push('<span class="mchip">' + (m.rabies || m.dhpp ? 'Vaccines on file' : 'Vaccines not listed') + '</span>');
  const a = alteredLabel(d); if (a) out.push('<span class="mchip">' + a + '</span>');
  if (m.hw === 'Negative') out.push('<span class="mchip">Heartworm negative</span>');
  return out.join('');
}

const tri = (v) => (v === true ? 'y' : v === false ? 'n' : '');
const fromTri = (s) => (s === 'y' ? true : s === 'n' ? false : null);

function score(d) {
  const p = state.profile; let s = 96; const good = [], heads = [];
  if (p.home === 'apt') {
    if (d.apt === true) good.push('Fine in an apartment');
    else if (d.apt === false) { s -= 25; heads.push('needs more room than an apartment'); }
    else { s -= 6; heads.push('apartment fit not assessed yet'); }
  }
  const diff = Math.abs(d.energy - p.energy);
  if (diff === 0) good.push('Energy matches your days'); else { s -= diff * 14; heads.push(diff === 2 ? 'energy is very different from your days' : 'energy is a step off from your days'); }
  [['kids', 'Good with kids', 'does better without kids', 30, 'kids'], ['cats', 'Cat-friendly', 'does better without cats', 25, 'cats'], ['dogs', 'Gets along with other dogs', 'does better as the only dog', 20, 'other dogs']].forEach((r) => {
    if (!p[r[0]]) return;
    if (d[r[0]] === true) good.push(r[1]); else if (d[r[0]] === false) { s -= r[3]; heads.push(r[2]); } else { s -= 8; heads.push('not yet assessed with ' + r[4]); }
  });
  if (p.home === 'house' && p.yard === false && d.apt === false) { s -= 8; heads.push('needs more room than a home without a yard'); }
  const care = careLevel(d);
  if (care > p.care) { s -= (care - p.care) * 16; heads.push('needs more medical care than you said you can take on'); }
  else if (care > 0) good.push('Care needs fit what you said');
  const sz = band(d.w).name;
  if (p.size && p.size !== 'any') {
    if (p.size === sz || (p.size === 'large' && sz === 'giant')) good.push('Size you asked for'); else { s -= 15; heads.push('is a ' + sz + ' dog and you prefer ' + p.size); }
  }
  if (p.stairs === true && mobilityNeeds(d)) { s -= 12; heads.push('has joint or back issues, so stairs may be hard'); }
  if (p.budget != null && d.med.monthly != null) {
    if (d.med.monthly > p.budget) { s -= 12; heads.push('care costs about $' + d.med.monthly + ' a month, above your budget'); } else if (care > 0) good.push('Care costs fit your budget');
  }
  if (p.experience === 'first' && care === 2) { s -= 8; heads.push('ongoing medical care can be a lot for a first dog, so ask what support the shelter offers'); }
  if (p.known && p.known.mode && p.mode !== 'adopt' && isUrgent(d)) good.push('A foster home could get this dog out in time');
  return { score: Math.max(20, Math.round(s)), good, heads };
}

const mobilityNeeds = (d) => /arthrit|hip|back|joint|stiff|mobility|spine|disc/i.test(d.med.cond.concat(d.med.meds).join(' '));
function rankKey(it) {
  const n = dLeft(it.d); let boost = 0;
  if (state.profile.known && state.profile.known.mode && state.profile.mode === 'foster' && n !== null && n >= 0) boost += 4;
  if (n !== null && n >= 0) boost += 6 + Math.max(0, 7 - n) * 2;
  boost += Math.min(3, daysIn(it.d) / 30);
  return it.score + boost;
}
const activeDogs = () => DOGS.filter((d) => d.status !== 'hold' && !isExpired(d));
function baseList() {
  return activeDogs().filter((d) => { const s = shelter(d.sid); return s && near(s) && (!state.shelterFilter || state.shelterFilter === d.sid); });
}
function buildQueue() {
  const ss = state.swipeSet;
  state.queue = baseList().filter((d) => ss ? ss.ids.indexOf(d.id) > -1 : state.filter === 'all' || (state.filter === 'urgent' && isUrgent(d)) || (state.filter === 'senior' && isSenior(d)))
    .map((d) => { const r = score(d); return { d, score: r.score, good: r.good, heads: r.heads, dist: dist(shelter(d.sid)) }; })
    .sort((a, b) => ss ? ss.ids.indexOf(a.d.id) - ss.ids.indexOf(b.d.id) : rankKey(b) - rankKey(a));
  state.idx = 0; state.undo = [];
}

function profileSummaryText() {
  const p = state.profile, k = p.known || {}, bits = [];
  if (k.home) bits.push(p.home === 'apt' ? 'I live in an apartment or condo' : p.yard === false ? 'I have a house without a yard' : 'I have a house with a yard');
  if (k.family) { const f = []; if (p.family.indexOf('u5') > -1) f.push('a child under 5'); if (p.family.indexOf('k12') > -1) f.push('a child 5 to 12'); if (p.family.indexOf('teen') > -1) f.push('a teenager'); if (p.family.indexOf('older') > -1) f.push('an older adult'); bits.push(f.length ? 'at home: ' + f.join(', ') : 'only adults live at home'); }
  if (k.pets && p.pets.length) bits.push('other pets: ' + p.pets.map((x) => ({ dogs: 'dog', cats: 'cat', other: 'other animals' }[x])).join(', '));
  if (k.sleep) bits.push({ early: 'I wake early and go to bed early', standard: 'I keep a standard sleep schedule', late: 'I am a night owl' }[p.sleep]);
  if (k.meals && p.meals.length) bits.push('I am home for ' + p.meals.join(', '));
  if (k.work) bits.push({ home: 'I work from home', hybrid: 'I work a hybrid schedule', office: 'I work a full day away from home', long: 'I am away 10 or more hours on workdays', night: 'I work night shifts' }[p.work]);
  if (k.experience) bits.push({ first: 'this would be my first dog', some: 'I have some experience with dogs', experienced: 'I am an experienced dog owner' }[p.experience]);
  if (k.alone) bits.push('the dog would be alone about ' + p.alone + ' hours a day');
  if (k.energy) bits.push({ 1: 'our days are couch time and short walks', 2: 'we would do daily walks', 3: 'we love hikes and runs' }[p.energy]);
  if (k.care) bits.push({ 0: 'I would prefer a dog without ongoing medical needs', 1: 'routine medication is fine', 2: 'I can manage ongoing medical care' }[p.care]);
  if (k.mode) bits.push({ adopt: 'I would like to adopt', foster: 'I would like to foster', either: 'I could adopt or foster' }[p.mode]);
  let t = bits.length ? 'A bit about me: ' + bits.join('; ') + '.' : '';
  if (p.notes && p.notes.length) t += (t ? ' ' : '') + 'I am also looking for: ' + p.notes.join('; ') + '.';
  if (p.day) t += (t ? ' ' : '') + 'In my own words: ' + p.day;
  return t;
}
function adopterSnap() {
  const p = state.profile, k = p.known || {}, o = {};
  ['home', 'energy', 'kids', 'cats', 'dogs', 'care', 'size', 'stairs', 'budget', 'experience', 'mode', 'alone'].forEach((f) => { o[f] = k[f] ? p[f] : null; });
  o.yard = k.home && p.home === 'house' ? p.yard : null; o.sleep = k.sleep ? p.sleep : null; o.work = k.work ? p.work : null;
  o.meals = k.meals ? p.meals.length : null; o.pets = k.pets ? p.pets.join('|') : null; o.older = k.family ? p.family.indexOf('older') > -1 : null; o.u5 = k.family ? p.family.indexOf('u5') > -1 : null;
  o.consent = !!p.consent; o.dayLen = p.day ? p.day.length : 0; return o;
}
function snapshotDog(d) {
  return { age: d.age, w: d.w, sex: d.sex, energy: d.energy, apt: d.apt, kids: d.kids, cats: d.cats, dogs: d.dogs, care: careLevel(d), cond: d.med.cond.length, meds: d.med.meds.length, urgent: isUrgent(d) ? 1 : 0, stay: daysIn(d), monthly: d.med.monthly, fee: d.fee ? 1 : 0, bar: barrierMap(d) };
}
function closeListing(id, kind) {
  const d = dogById(id); if (!d) return;
  const inq = state.inquiries.filter((q) => q.dogId === id).sort((a, b) => (a.status === 'invited' ? 0 : 1) - (b.status === 'invited' ? 0 : 1) || (a.date < b.date ? 1 : -1))[0];
  state.outcomes.push({ id: uid(), dogId: id, dogCid: d.cid || null, dogName: d.name, sid: d.sid, kind, date: iso(TODAY), dog: snapshotDog(d), adopter: inq && inq.snap ? inq.snap.profile : null, fit: inq && inq.snap ? inq.snap.score : null, status: 'unknown', reason: '', days: '' });
  if (inq) inq.status = 'closed';
}
const inqFor = (id) => state.inquiries.filter((q) => q.dogId === id)[0];
function shareText(d) {
  const sh = shelter(d.sid), n = dLeft(d);
  return d.name + ', ' + ageText(d.age) + ', ' + d.mix + ', ' + d.w + ' lb. ' + stage(d).label + ' dog.\n' +
    'At ' + sh.name + '.\n' +
    (n !== null && n >= 0 ? 'On the euthanasia list: ' + leftText(n).toLowerCase() + ' (' + fmtDate(d.deadline) + '). Adopt, foster, or share.\n' : '') +
    '"' + d.bio + '"\n' + 'Care needs: ' + careLabel(careLevel(d)).toLowerCase() + '.\nShared from Tailwise';
}
