'use strict';

/* ---------- editor (add or edit one dog) ---------- */
let draft = null, draftBlobs = {}, removedRecs = [], draftPhoto = '', photoPending = false;
function blankDog() {
  return { id: 0, sid: MY_SHELTER, name: '', sex: '', w: '', age: '', mix: '', energy: 2, apt: null, kids: null, cats: null, dogs: null, house: 'House-trained', leash: 'Not yet assessed', h: 0,
    bio: '', routine: '', quirk: '', photo: '', status: 'available', intake: iso(TODAY), deadline: '', confirmed: nowStamp(), fee: false,
    med: { cond: [], meds: [], rabies: '', dhpp: '', bord: '', hw: 'Not tested', alt: 'Unknown', chip: false, diet: '', monthly: null }, hist: [], recs: [], barriers: [], reviewed: false, listing: { views: '', apps: '', declined: '', note: '' } };
}
function openEditor(id) {
  state.editing = id; draft = id === 'new' ? blankDog() : clone(dogById(id)); draftBlobs = {}; removedRecs = []; draftPhoto = draft.photo || ''; photoPending = false;
  renderShelters(); window.scrollTo({ top: 0 });
}
const sel = (id, val, opts) => '<select id="' + id + '">' + opts.map((o) => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
const triSel = (id, val) => sel(id, tri(val), [['', 'Not assessed'], ['y', 'Yes'], ['n', 'No']]);
function renderEditor(el) {
  const d = draft, m = d.med, isNew = state.editing === 'new';
  const leashOpts = ['Not yet assessed', 'Easy on leash', 'Good on leash', 'Knows heel', 'Slow and steady', 'Pulls a bit', 'Still learning']; if (leashOpts.indexOf(d.leash) < 0) leashOpts.push(d.leash);
  el.innerHTML =
    '<div class="panel tight"><div class="row-head"><h2>' + (isNew ? 'Add a dog' : 'Edit ' + esc(d.name)) + '</h2><button class="linkbtn" data-act="ed-cancel">Back to listings</button></div><p class="help">Only name, weight and age are required. Add medical details, records and history now or later. Every section can be opened or closed.</p></div>' +
    '<form id="ed-form" class="form" novalidate>' +
    '<details class="ed" open><summary>Basics</summary><div class="in"><div class="grid2"><div><label class="lab" for="e-name">Name</label><input id="e-name" value="' + esc(d.name) + '"></div><div><label class="lab" for="e-mix">Breed or mix</label><input id="e-mix" value="' + esc(d.mix) + '" placeholder="Terrier mix"></div></div>' +
    '<div class="grid3"><div><label class="lab" for="e-sex">Sex</label>' + sel('e-sex', d.sex, [['', 'Not listed'], ['F', 'Female'], ['M', 'Male']]) + '</div><div><label class="lab" for="e-w">Weight (lb)</label><input id="e-w" type="number" min="1" max="250" inputmode="numeric" value="' + esc(d.w) + '"></div><div><label class="lab" for="e-age">Estimated age (years)</label><input id="e-age" type="number" min="0" max="25" step="0.5" inputmode="decimal" value="' + esc(d.age) + '"></div></div>' +
    '<p class="stage" id="stage-prev" style="visibility:hidden">Life stage</p>' +
    '<div><label class="lab" for="e-intake">Intake date</label><input id="e-intake" type="date" value="' + esc(d.intake) + '"></div>' +
    '<div><label class="lab" for="e-photo">Photo (optional)</label><input id="e-photo" type="file" accept="image/*"><img class="thumb" id="e-thumb" alt="Photo preview"' + (draftPhoto ? ' src="' + draftPhoto + '"' : ' hidden') + '>' + (draftPhoto ? '<button type="button" class="linkbtn" data-act="ed-photo-rm" style="margin-top:6px">Remove photo</button>' : '') + '</div>' +
    '<div class="terms" id="photo-terms" hidden><b>Photo terms</b><ul><li>You took this photo or have permission to use it.</li><li>No identifiable people unless they agreed.</li><li>Hidden location data is removed automatically.</li><li>We remove photos on request.</li></ul><label><input type="checkbox" id="e-pagree"> I confirm these photo terms</label></div>' +
    '<p class="help">No photo? List the dog with a placeholder. Matching never depends on a photo.</p></div></details>' +
    '<details class="ed" open><summary>Personality and home fit</summary><div class="in"><div class="grid2"><div><label class="lab" for="e-energy">Energy</label>' + sel('e-energy', d.energy, [[1, 'Low: couch and short walks'], [2, 'Medium: daily walks'], [3, 'High: hikes and runs']]) + '</div><div><label class="lab" for="e-house">House training</label>' + sel('e-house', d.house, ['House-trained', 'Crate-trained', 'Training in progress', 'Not yet assessed']) + '</div></div>' +
    '<div class="grid2"><div><label class="lab" for="e-apt">Fine in an apartment</label>' + triSel('e-apt', d.apt) + '</div><div><label class="lab" for="e-kids">Good with kids</label>' + triSel('e-kids', d.kids) + '</div><div><label class="lab" for="e-cats">Good with cats</label>' + triSel('e-cats', d.cats) + '</div><div><label class="lab" for="e-dogs">Good with other dogs</label>' + triSel('e-dogs', d.dogs) + '</div></div>' +
    '<p class="help">"Not assessed" is shown to adopters as unknown. It is never treated as a yes or a no.</p>' +
    '<div><label class="lab" for="e-leash">On leash</label>' + sel('e-leash', d.leash, leashOpts) + '</div>' +
    '<div><label class="lab" for="e-bio">Story, in the dog\'s voice</label><textarea id="e-bio" placeholder="What is this dog like to live with?">' + esc(d.bio) + '</textarea></div>' +
    '<div class="grid2"><div><label class="lab" for="e-routine">Daily life</label><input id="e-routine" value="' + esc(d.routine) + '" placeholder="Two short walks, one long nap"></div><div><label class="lab" for="e-quirk">A quirk</label><input id="e-quirk" value="' + esc(d.quirk) + '"></div></div></div></details>' +
    '<details class="ed" open><summary>Medical summary</summary><div class="in"><div class="grid2"><div><label class="lab" for="e-cond">Conditions (one per line)</label><textarea id="e-cond" placeholder="Early arthritis">' + esc(m.cond.join('\n')) + '</textarea></div><div><label class="lab" for="e-meds">Medications (one per line)</label><textarea id="e-meds" placeholder="Carprofen 25 mg, twice daily">' + esc(m.meds.join('\n')) + '</textarea></div></div>' +
    '<p class="chip" id="care-prev">Care level</p>' +
    '<div class="grid3"><div><label class="lab" for="e-rab">Rabies vaccine</label><input id="e-rab" type="date" value="' + esc(m.rabies) + '"></div><div><label class="lab" for="e-dhpp">DHPP vaccine</label><input id="e-dhpp" type="date" value="' + esc(m.dhpp) + '"></div><div><label class="lab" for="e-bord">Bordetella</label><input id="e-bord" type="date" value="' + esc(m.bord) + '"></div></div>' +
    '<div class="grid3"><div><label class="lab" for="e-hw">Heartworm</label>' + sel('e-hw', m.hw, ['Negative', 'Positive, treated', 'Positive, untreated', 'Not tested']) + '</div><div><label class="lab" for="e-alt">Spayed or neutered</label>' + sel('e-alt', m.alt, ['Yes', 'No', 'Unknown']) + '</div><div><label class="lab" for="e-monthly">Est. monthly care ($)</label><input id="e-monthly" type="number" min="0" inputmode="numeric" value="' + esc(m.monthly == null ? '' : m.monthly) + '"></div></div>' +
    '<div><label class="lab" for="e-diet">Diet</label><input id="e-diet" value="' + esc(m.diet) + '" placeholder="Soft food, small meals"></div>' +
    '<div class="checks"><label><input type="checkbox" id="e-chip"' + (m.chip ? ' checked' : '') + '> Microchipped</label><label><input type="checkbox" id="e-fee"' + (d.fee ? ' checked' : '') + '> Adoption fee is sponsored or waived</label></div></div></details>' +
    '<details class="ed" open><summary>Medical records</summary><div class="in"><p class="help">Add vaccination records, exam notes, lab results, x-rays, surgery notes and behavior evaluations. Up to 8 MB each. Records are shared with people who send interest unless you choose Everyone.</p>' +
    '<label class="drop" id="drop"><input type="file" id="e-files" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.txt,.csv,.json,.md,.doc,.docx" class="sr"><b>Add medical files</b><span>Drag files here, or tap to choose</span></label><div id="e-recs" class="list"></div></div></details>' +
    '<details class="ed" open><summary>History</summary><div class="in"><div id="e-hist"></div>' +
    '<div class="grid3"><div><label class="lab" for="h-date">Date</label><input id="h-date" type="date" value="' + iso(TODAY) + '"></div><div><label class="lab" for="h-type">Kind</label>' + sel('h-type', 'Note', HIST_TYPES) + '</div></div>' +
    '<div><label class="lab" for="h-text">What happened</label><input id="h-text" placeholder="Surrendered when his owner moved"></div><div class="row-actions"><button type="button" class="btn small" data-act="hist-add">Add to history</button></div>' +
    '<div><label class="lab" for="h-paste">Or paste history, one dated line each</label><textarea class="mono" id="h-paste" placeholder="2026-10-02: Surrendered by owner&#10;2026-10-05: Dental cleaning"></textarea></div><div class="row-actions"><button type="button" class="btn small ghost" data-act="hist-paste">Add pasted lines</button></div></div></details>' +
    '<details class="ed" open><summary>Why this dog is not being adopted</summary><div class="in"><p class="help">Be as specific as you can. These reasons feed your open cases, the area insights and the matching model. Suggestions come from the details above. Confirm or correct them.</p><div id="e-bar" class="list"></div>' +
    '<div class="row-actions"><button type="button" class="btn small" data-act="bar-add">Add a reason</button><button type="button" class="btn small ghost" data-act="bar-suggest">Suggest from this dog\'s file</button></div>' +
    '<div class="grid3"><div><label class="lab" for="e-views">Listing views</label><input id="e-views" type="number" min="0" inputmode="numeric" value="' + esc(d.listing.views) + '"></div><div><label class="lab" for="e-apps">Applications</label><input id="e-apps" type="number" min="0" inputmode="numeric" value="' + esc(d.listing.apps) + '"></div><div><label class="lab" for="e-decl">Declined or withdrawn</label><input id="e-decl" type="number" min="0" inputmode="numeric" value="' + esc(d.listing.declined) + '"></div></div>' +
    '<div><label class="lab" for="e-dnote">Main reason applicants passed or were declined</label><input id="e-dnote" value="' + esc(d.listing.note) + '" placeholder="Worried about vet bills"></div></div></details>' +
    '<details class="ed" open><summary>Urgency and listing</summary><div class="in"><div class="checks"><label><input type="checkbox" id="e-urg"' + (d.deadline ? ' checked' : '') + '> On a time-limited list (euthanasia list)</label></div>' +
    '<div id="urg-wrap" class="terms"' + (d.deadline ? '' : ' hidden') + '><div><label class="lab" for="e-deadline">Euthanasia date</label><input id="e-deadline" type="date" value="' + esc(d.deadline) + '"></div><label><input type="checkbox" id="e-uconf"> I confirm this dog is on our euthanasia list and the date is accurate</label></div>' +
    '<div class="checks"><label><input type="checkbox" id="e-hold"' + (d.status === 'hold' ? ' checked' : '') + '> Pause this listing (adoption pending)</label></div></div></details>' +
    '<p class="err" id="ed-err" hidden></p><div class="row-actions"><button class="btn" type="submit">' + (isNew ? 'Publish listing' : 'Save changes') + '</button><button type="button" class="btn ghost" data-act="ed-cancel">Cancel</button></div></form>';
  renderEdRecs(); renderEdHist(); renderEdBars(); updateStagePrev(); updateCarePrev();
}
function renderEdBars() {
  const box = $('e-bar'); if (!box) return;
  const so = (id, val, opts, bf) => '<select id="' + id + '" data-bf="' + bf + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  box.innerHTML = draft.barriers.length ? draft.barriers.map((b) => '<div class="brow" data-bid="' + b.id + '"><div class="grid2"><div><label class="lab" for="bt-' + b.id + '">Reason</label>' + so('bt-' + b.id, b.type, BARRIER_TYPES.map((t) => [t, t]), 'type') + '</div>' +
    '<div><label class="lab" for="bs-' + b.id + '">How much it matters</label>' + so('bs-' + b.id, b.sev, [[1, 'Minor'], [2, 'Moderate'], [3, 'Major']], 'sev') + '</div></div>' +
    '<div><label class="lab" for="bd-' + b.id + '">What exactly</label><input id="bd-' + b.id + '" data-bf="detail" value="' + esc(b.detail) + '" placeholder="Be specific: numbers, dates, what adopters said"></div>' +
    '<div><label class="lab" for="bf-' + b.id + '">What would help</label><input id="bf-' + b.id + '" data-bf="fix" value="' + esc(b.fix) + '"></div>' +
    '<div class="row-actions"><button type="button" class="linkbtn" data-act="bar-rm" data-bid="' + b.id + '">Remove this reason</button></div></div>').join('') : '<p class="help">No reasons added yet. Tap Suggest, or add one.</p>';
}
function tempDogFromForm() {
  const v = (id) => ($(id) ? $(id).value.trim() : '');
  return Object.assign(clone(draft), { w: parseFloat(v('e-w')) || 0, age: parseFloat(v('e-age')) || 0, intake: parseDate(v('e-intake')) || draft.intake, apt: fromTri(v('e-apt')), kids: fromTri(v('e-kids')), cats: fromTri(v('e-cats')), dogs: fromTri(v('e-dogs')), photo: draftPhoto, bio: v('e-bio'),
    med: Object.assign({}, draft.med, { cond: splitList(v('e-cond')), meds: splitList(v('e-meds')), monthly: v('e-monthly') === '' ? null : +v('e-monthly') }) });
}
function updateStagePrev() {
  const p = $('stage-prev'); if (!p) return; const w = parseFloat($('e-w').value), a = parseFloat($('e-age').value);
  if (w > 0 && a >= 0) { p.textContent = 'Life stage: ' + stageText({ w, age: a }); p.style.visibility = 'visible'; } else p.style.visibility = 'hidden';
}
function updateCarePrev() {
  const p = $('care-prev'); if (!p) return;
  p.textContent = 'Care level for adopters: ' + careLabel(careLevel({ med: { cond: splitList($('e-cond').value), meds: splitList($('e-meds').value) } }));
}
function guessRecType(n) {
  n = n.toLowerCase();
  if (/vacc|rabies|dhpp|shot/.test(n)) return 'Vaccination'; if (/lab|cbc|blood|panel|urin|result/.test(n)) return 'Lab results'; if (/xray|x-ray|radio|ultrasound|echo|imaging/.test(n)) return 'Imaging';
  if (/surg|dental|spay|neuter|op/.test(n)) return 'Surgery / dental'; if (/behav|temperament|eval/.test(n)) return 'Behavior evaluation'; if (/intake|history|surrender/.test(n)) return 'Intake / history'; if (/exam|soap|vet|visit|note/.test(n)) return 'Exam'; return 'Other';
}
const guessMime = (n) => ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', txt: 'text/plain', csv: 'text/csv', json: 'application/json', md: 'text/markdown' }[(n.split('.').pop() || '').toLowerCase()] || 'application/octet-stream');
const readDataURL = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
async function addFiles(files) {
  for (const f of Array.from(files)) {
    if (f.size > 8 * 1048576) { toast(f.name + ' is over 8 MB. Choose a smaller file.'); continue; }
    const mime = f.type || guessMime(f.name), rec = { id: uid(), name: f.name, type: guessRecType(f.name), date: iso(TODAY), vis: 'inquiry', size: f.size, mime };
    try {
      if ((/^text\//.test(mime) || /\.(txt|csv|md|json)$/i.test(f.name)) && f.size <= 60000) rec.text = await f.text();
      else draftBlobs[rec.id] = { mime, data: await readDataURL(f) };
    } catch (e) { toast('Could not read ' + f.name + '.'); continue; }
    draft.recs.push(rec);
  }
  renderEdRecs();
}
function renderEdRecs() {
  const box = $('e-recs'); if (!box) return;
  if (!draft.recs.length) { box.innerHTML = '<p class="help">No files yet.</p>'; return; }
  box.innerHTML = draft.recs.map((r) => {
    const dated = r.text ? parseHistoryText(r.text).length : 0;
    return '<div class="rec" data-rid="' + r.id + '"><div class="rec-top"><div class="rec-name">' + esc(r.name) + '</div><span class="help">' + sizeText(r.size || 0) + '</span></div>' +
      '<div class="grid3"><div><label class="lab" for="rt-' + r.id + '">Kind</label><select id="rt-' + r.id + '" data-rf="type">' + REC_TYPES.map((t) => '<option' + (t === r.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
      '<div><label class="lab" for="rd-' + r.id + '">Date</label><input type="date" id="rd-' + r.id + '" data-rf="date" value="' + esc(r.date) + '"></div>' +
      '<div><label class="lab" for="rv-' + r.id + '-s">Who can see it</label><select id="rv-' + r.id + '-s" data-rf="vis"><option value="inquiry"' + (r.vis === 'inquiry' ? ' selected' : '') + '>After they send interest</option><option value="public"' + (r.vis === 'public' ? ' selected' : '') + '>Everyone</option></select></div></div>' +
      '<div class="row-actions">' + (dated ? '<button type="button" class="btn small ghost" data-act="rec-hist" data-rid="' + r.id + '">Add ' + dated + ' dated line' + (dated === 1 ? '' : 's') + ' to history</button>' : '') + '<button type="button" class="btn small ghost" data-act="rec-rm" data-rid="' + r.id + '">Remove</button></div></div>';
  }).join('');
}
function renderEdHist() {
  const box = $('e-hist'); if (!box) return;
  if (!draft.hist.length) { box.innerHTML = '<p class="help">No history yet. Adopters see this as a timeline, so add where the dog came from and anything that happened since.</p>'; return; }
  box.innerHTML = '<ol class="tl">' + draft.hist.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((h) => '<li class="' + (h.type === 'Urgent' ? 't-urgent' : '') + '"><span class="when">' + esc(fmtDate(h.date)) + '</span><span><span class="kind">' + esc(h.type) + '.</span> ' + esc(h.text) + ' <button type="button" class="linkbtn" data-act="hist-rm" data-hid="' + h.id + '">Remove</button></span></li>').join('') + '</ol>';
}
function handlePhoto(f) {
  const thumb = $('e-thumb'); photoPending = false; $('photo-terms').hidden = !f;
  if (!f) return; photoPending = true;
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      /* Redrawing onto a canvas drops hidden metadata such as GPS location. */
      const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try { draftPhoto = c.toDataURL('image/jpeg', 0.82); } catch (_) { draftPhoto = ''; }
      if (draftPhoto) { thumb.src = draftPhoto; thumb.hidden = false; }
    };
    img.onerror = () => { draftPhoto = ''; toast('That image could not be read.'); };
    img.src = r.result;
  };
  r.readAsDataURL(f);
}
function saveEditor() {
  const d = draft, err = $('ed-err'), v = (id) => $(id).value.trim();
  const fail = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center' }); };
  const name = v('e-name'), w = parseFloat($('e-w').value), age = parseFloat($('e-age').value);
  if (!name || !(w > 0) || !(age >= 0)) return fail('Add a name, weight and age.');
  if (photoPending && !draftPhoto) return fail('The photo is still loading. Try again in a moment.');
  if (!$('photo-terms').hidden && !$('e-pagree').checked) return fail('Confirm the photo terms to use this photo, or remove it to list the dog without one.');
  const urg = $('e-urg').checked;
  if (urg && !parseDate($('e-deadline').value)) return fail('Add the euthanasia date, or untick the time-limited option.');
  if (urg && !$('e-uconf').checked) return fail('Confirm the dog is on your euthanasia list and the date is accurate, or untick the time-limited option.');
  Object.assign(d, { name, sex: $('e-sex').value, mix: v('e-mix') || 'Mixed breed', w, age, intake: parseDate($('e-intake').value) || iso(TODAY),
    energy: +$('e-energy').value, house: $('e-house').value, apt: fromTri($('e-apt').value), kids: fromTri($('e-kids').value), cats: fromTri($('e-cats').value), dogs: fromTri($('e-dogs').value),
    leash: $('e-leash').value, bio: v('e-bio') || 'The shelter is still writing ' + name + "'s story.", routine: v('e-routine'), quirk: v('e-quirk'), fee: $('e-fee').checked,
    deadline: urg ? parseDate($('e-deadline').value) : '', status: $('e-hold').checked ? 'hold' : 'available', confirmed: nowStamp(), photo: draftPhoto || '' });
  d.h = hueOf(name);
  d.barriers = d.barriers.filter((b) => b.type); d.reviewed = true;
  const num = (id) => ($(id).value === '' ? '' : Math.max(0, Math.round(+$(id).value)));
  d.listing = { views: num('e-views'), apps: num('e-apps'), declined: num('e-decl'), note: v('e-dnote') };
  d.med = { cond: splitList($('e-cond').value), meds: splitList($('e-meds').value), rabies: parseDate($('e-rab').value), dhpp: parseDate($('e-dhpp').value), bord: parseDate($('e-bord').value),
    hw: $('e-hw').value, alt: $('e-alt').value, chip: $('e-chip').checked, diet: v('e-diet'), monthly: $('e-monthly').value === '' ? null : Math.max(0, +$('e-monthly').value) };
  const isNew = state.editing === 'new'; if (isNew) assignId(d);
  const i = DOGS.findIndex((x) => x.id === d.id); if (i > -1) DOGS[i] = d; else DOGS.push(d);
  d.recs.forEach((r) => { if (draftBlobs[r.id]) store.set('rec:' + r.id, draftBlobs[r.id]); });
  removedRecs.forEach((id) => store.del('rec:' + id));
  state.editing = null; persist(); updateBadges(); renderShelters(); window.scrollTo({ top: 0 });
  toast(isNew ? d.name + ' is listed and now appears in Browse.' : 'Saved changes to ' + d.name + '.');
}
