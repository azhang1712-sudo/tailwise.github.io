'use strict';

/* ---------- Profile sheet (what adopters see) ---------- */
function medicalHTML(d) {
  const m = d.med, none = '<span class="help">None listed</span>';
  const list = (a) => (a.length ? '<ul>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : none);
  const vax = [['Rabies', m.rabies], ['DHPP', m.dhpp], ['Bordetella', m.bord]].filter((v) => v[1]).map((v) => esc(v[0]) + ': ' + fmtDate(v[1])).join('<br>');
  return '<dl class="kv"><dt>Conditions</dt><dd>' + list(m.cond) + '</dd><dt>Medications</dt><dd>' + list(m.meds) + '</dd>' +
    '<dt>Vaccines</dt><dd>' + (vax || '<span class="help">Not listed</span>') + '</dd>' +
    '<dt>Heartworm</dt><dd>' + esc(m.hw || 'Not tested') + '</dd><dt>Spay or neuter</dt><dd>' + (alteredLabel(d) || 'Unknown') + '</dd>' +
    '<dt>Microchip</dt><dd>' + (m.chip ? 'Yes' : 'No') + '</dd>' + (m.diet ? '<dt>Diet</dt><dd>' + esc(m.diet) + '</dd>' : '') +
    (m.monthly ? '<dt>Care cost</dt><dd>About $' + m.monthly + ' a month (shelter estimate)</dd>' : '') +
    '<dt>Adoption fee</dt><dd>' + (d.fee ? 'Sponsored, so it is waived' : 'Set by the shelter') + '</dd></dl>';
}
function recsHTML(d, unlocked) {
  if (!d.recs.length) return '<p class="help">No documents uploaded yet. You can ask the shelter for the full file.</p>';
  return d.recs.map((r) => {
    const open = unlocked || r.vis === 'public';
    return '<div class="rec"><div class="rec-top"><div style="min-width:0"><div class="rec-name">' + esc(r.name) + '</div><span class="help">' + esc(r.type) + ' · ' + esc(fmtDate(r.date)) + ' · ' + sizeText(r.size || 0) + '</span></div>' +
      (open ? '<button class="btn small ghost" data-act="rec" data-dog="' + d.id + '" data-rec="' + r.id + '">View</button>' : '<span class="chip plain">Shared after you send interest</span>') + '</div>' +
      '<div id="rv-' + r.id + '" hidden></div></div>';
  }).join('');
}
function historyHTML(d) {
  if (!d.hist.length) return '<p class="help">No history entered yet.</p>';
  return '<ol class="tl">' + d.hist.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((h) =>
    '<li class="' + (h.type === 'Urgent' ? 't-urgent' : '') + '"><span class="when">' + esc(fmtDate(h.date)) + '</span><span><span class="kind">' + esc(h.type) + '.</span> ' + esc(h.text) + '</span></li>').join('') + '</ol>';
}
function openProfile(id, asShelter) {
  const d = dogById(id); if (!d) return;
  const sh = shelter(d.sid), r = score(d), n = dLeft(d), inq = inqFor(id), unlocked = !!asShelter || !!inq;
  const saved = state.saved.indexOf(id) > -1;
  const badges = (n !== null && n >= 0 ? '<span class="pill">Urgent · ' + leftText(n) + '</span>' : '') + (d.fee ? '<span class="pill fee">Adoption fee sponsored</span>' : '') +
    '<div class="photo-cap"><h3 id="sheet-title">' + esc(d.name) + '</h3><span>' + ageText(d.age) + ' · ' + d.w + ' lb · ' + esc(d.mix) + '</span></div>';
  openSheet(
    photoHTML(d, badges) +
    '<div class="sec"><span class="where">' + esc(sh.name) + ' · ' + dist(sh) + ' mi away</span><span class="stage">' + esc(stageText(d)) + '</span>' +
    '<div class="traits">' + traitsOf(d).map((t) => '<span class="trait">' + esc(t) + '</span>').join('') + '</div>' +
    '<p class="bio"><small>In my words</small>' + esc(d.bio) + '</p>' +
    (d.routine || d.quirk ? '<dl class="kv">' + (d.routine ? '<dt>Daily life</dt><dd>' + esc(d.routine) + '</dd>' : '') + (d.quirk ? '<dt>Quirk</dt><dd>' + esc(d.quirk) + '</dd>' : '') + '<dt>At shelter</dt><dd>' + daysIn(d) + ' days</dd></dl>' : '') + '</div>' +
    urgentBox(d) +
    (asShelter ? '' : '<div class="fit">' + (r.good.length ? '<span><b>Why you match:</b> ' + r.good.join(', ') + '.</span>' : '') + (r.heads.length ? '<span class="heads"><b>Heads up:</b> ' + r.heads.join('; ') + '.</span>' : '') + '<span>' + r.score + '% fit for your answers.</span></div>') +
    '<div class="sec"><h4>Medical summary</h4><div class="traits">' + medChips(d) + '</div>' + medicalHTML(d) + '</div>' +
    '<div class="sec"><h4>Medical records</h4>' + (d.recs.some((x) => x.vis !== 'public') && !unlocked ? '<p class="help">The shelter shares full records with people who send interest. This keeps a dog\'s file with serious adopters.</p>' : '') + recsHTML(d, unlocked) + '</div>' +
    '<div class="sec"><h4>History</h4>' + historyHTML(d) + '</div>' + barriersHTML(d) +
    (inq && inq.status === 'invited' ? '<div class="note"><b>' + esc(sh.name) + ' invited you to meet ' + esc(d.name) + '.</b> Bring photo ID and your questions. Ask to see the full medical file, the adoption fee and any sponsorship, and what first-month care looks like.</div>' : '') +
    (asShelter ? '' : '<div class="row-actions">' + (inq ? '<span class="chip">' + (inq.status === 'invited' ? 'Invited to meet' : 'Interest sent') + '</span>' : '<button class="btn" data-act="inquire" data-id="' + id + '">Want to adopt</button>') +
      '<button class="btn ghost" data-act="' + (saved ? 'unsave-close' : 'save-close') + '" data-id="' + id + '">' + (saved ? 'Remove from saved' : 'Save') + '</button><button class="btn ghost" data-act="share" data-id="' + id + '">Share profile</button></div>' +
      '<details class="how"><summary>Report a problem with this listing or photo</summary><p>Tailwise cannot pass reports along yet. Contact the shelter directly' + (sh.email || sh.phone ? ': ' + esc([sh.email, sh.phone].filter(Boolean).join(' · ')) : '') + '.</p></details>'));
}

async function toggleRec(dogId, recId, btn) {
  const box = $('rv-' + recId); if (!box) return;
  if (!box.hidden) { box.hidden = true; btn.textContent = 'View'; return; }
  const d = dogById(dogId), r = d && d.recs.filter((x) => x.id === recId)[0]; if (!r) return;
  let html = '';
  if (r.text) html = '<pre>' + esc(r.text.slice(0, 6000)) + '</pre>';
  else {
    const f = await store.get('rec:' + recId);
    if (f && f.data && /^image\//.test(f.mime)) html = '<img alt="' + esc(r.name) + '" src="' + f.data + '">';
    else html = '<p class="help">' + (f ? 'This file type can\'t be previewed here. Ask the shelter for a copy.' : 'The file for this record is not stored in this browser.') + '</p>';
  }
  box.innerHTML = html; box.hidden = false; btn.textContent = 'Hide';
}

/* ---------- Interest, share and match sheets ---------- */
const INTENTS = ['Adopt', 'Foster', 'Foster to adopt', 'Rescue group that can pull this dog', 'Help by sharing or transport'];
function openInquiry(id) {
  const d = dogById(id); if (!d) return; const sh = shelter(d.sid), inq = inqFor(id), n = dLeft(d);
  if (inq) { openProfile(id); return; }
  openSheet('<div><h2 id="sheet-title">Tell ' + esc(sh.name) + ' about your interest in ' + esc(d.name) + '</h2><p class="lede" style="margin-top:8px">' +
    (n !== null && n >= 0 ? esc(d.name) + ' has ' + leftText(n).toLowerCase() + '. A quick note helps staff act on it today.' : 'A short note is enough. Staff will follow up.') + '</p></div>' +
    '<form class="form" id="inq-form" data-dog="' + id + '" novalidate>' +
    '<div class="grid2"><div><label class="lab" for="i-name">Your name</label><input id="i-name" autocomplete="name"></div><div><label class="lab" for="i-contact">Email or phone</label><input id="i-contact" autocomplete="email"></div></div>' +
    '<div><label class="lab" for="i-intent">How can you help?</label><select id="i-intent">' + INTENTS.map((x, i) => '<option' + (n !== null && n >= 0 && i === 1 ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
    '<div><label class="lab" for="i-msg">Message (optional)</label><textarea id="i-msg" placeholder="Tell them about your home and any experience with senior or medical-needs dogs.">' + esc(profileSummaryText()) + '</textarea></div>' +
    '<div class="terms"><label><input type="checkbox" id="i-ok"> Share my name and contact with ' + esc(sh.name) + '</label></div>' +
    '<p class="err" id="i-err" hidden>Add your name, an email or phone, and tick the box to share them.</p>' +
    '<p class="help">' + (cloud.on ? 'Your note goes to the shelter\'s Tailwise inbox with your name and contact. Your home answers are included only if you ticked the consent box in the quiz.' : 'Tailwise cannot deliver messages yet. After you tap Send, you get the shelter\'s contact details and a copy of your note to send them directly.') + '</p>' +
    '<button class="btn" type="submit">Send interest</button></form>');
}
function submitInquiry(form) {
  const id = +form.dataset.dog, d = dogById(id); if (!d) return;
  const name = $('i-name').value.trim(), contact = $('i-contact').value.trim();
  if (!name || !contact || !$('i-ok').checked) { $('i-err').hidden = false; return; }
  const q = { id: uid(), dogId: id, name, contact, intent: $('i-intent').value, msg: $('i-msg').value.trim(), date: nowStamp(), status: 'new', snap: { profile: adopterSnap(), score: score(d).score } };
  state.inquiries.push(q);
  if (state.saved.indexOf(id) < 0) state.saved.push(id);
  persist(); updateBadges(); closeSheet();
  const after = () => { sentSheet(d, q); if (state.view === 'saved' || state.view === 'browse' || state.view === 'why' || state.view === 'shelters') rerender(); };
  if (cloud.on) { toast('Sending to ' + shelter(d.sid).name + '…'); pushInquiry(q, d).then(after).catch((e) => { toast('Could not reach Tailwise (' + e.message + '). It is saved here and will retry.'); after(); }); }
  else { toast('Saved. Now send your note to ' + shelter(d.sid).name + ' directly.'); after(); }
}
function openShare(text, title) {
  openSheet('<div><h2 id="sheet-title">' + esc(title) + '</h2><p class="lede" style="margin-top:8px">Copy this and post it anywhere. Many dogs are pulled by a rescue or foster who only saw a share.</p></div>' +
    '<textarea class="copyfield" id="share-text" readonly>' + esc(text) + '</textarea><div class="row-actions"><button class="btn" data-act="copy">Copy text</button><button class="btn ghost" data-act="close">Done</button></div>');
}
function openMatch(q) {
  const d = dogById(q.dogId); if (!d) return; const sh = shelter(d.sid);
  state.seen[q.id] = true; persist();
  openSheet(photoHTML(d, '<div class="photo-cap"><h3 id="sheet-title">It\'s a match</h3><span>' + esc(sh.name) + ' invited you to meet ' + esc(d.name) + '</span></div>') +
    '<div class="sec"><h4>Before you go</h4><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px"><li>Bring photo ID and a list of questions.</li><li>Ask to read the full medical file for ' + esc(d.name) + '.</li><li>Ask about the adoption fee and any sponsorship.</li><li>Ask what the first month of care costs and who to call with questions.</li></ul></div>' +
    '<div class="row-actions"><button class="btn" data-act="profile" data-id="' + d.id + '">Open profile</button><button class="btn ghost" data-act="close">Later</button></div>');
}
function checkMatches() {
  const q = state.inquiries.filter((x) => x.status === 'invited' && !state.seen[x.id])[0];
  if (q && $('sheet').hidden) openMatch(q);
}

function sentSheet(d, q) {
  const sh = shelter(d.sid), msg = 'Hello, I am interested in ' + d.name + ' (' + ageText(d.age) + ', ' + d.mix + '). ' + (q.intent ? 'I would like to: ' + q.intent.toLowerCase() + '. ' : '') + (q.msg ? '\n\n' + q.msg + '\n\n' : '') + 'Contact: ' + q.name + ', ' + q.contact + '. Sent via Tailwise.';
  openSheet('<div><h2 id="sheet-title">' + (q.synced ? 'Sent to ' : 'Send this to ') + esc(sh.name) + '</h2><p class="lede" style="margin-top:8px">' + (q.synced ? 'The shelter can see your interest in their Tailwise inbox. You can also reach them directly below.' : 'Your interest is saved in Saved on this device. To reach the shelter, use their contact details below. Tailwise could not deliver it for you.') + '</p></div>' +
    '<dl class="kv"><dt>Shelter</dt><dd>' + esc(sh.name) + '</dd>' + (sh.email ? '<dt>Email</dt><dd>' + esc(sh.email) + '</dd>' : '') + (sh.phone ? '<dt>Phone</dt><dd>' + esc(sh.phone) + '</dd>' : '') + (sh.address ? '<dt>Address</dt><dd>' + esc(sh.address) + '</dd>' : '') + '</dl>' +
    '<textarea class="mono" id="share-text" readonly>' + esc(msg) + '</textarea><div class="row-actions"><button class="btn" data-act="copy">Copy message</button><button class="btn ghost" data-act="close">Done</button></div>');
}
