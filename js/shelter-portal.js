'use strict';

/* ---------- Shelter portal ---------- */
function renderShelters() {
  const el = $('shelters');
  if (!state.auth) { renderGate(el); return; }
  if (state.editing) { renderEditor(el); return; }
  renderDash(el);
}
async function hashPw(pw, salt) {
  const s = salt + '|' + pw;
  try { if (window.crypto && crypto.subtle) { const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.prototype.map.call(new Uint8Array(buf), (x) => pad(x.toString(16)).slice(-2)).join(''); } } catch (_) {}
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'weak' + h;
}
const shelterId = () => { const c = uid(); return { cid: c, id: numId(c) }; };
function renderGate(el) {
  if (cloud.on) { renderCloudGate(el); return; }
  if (!SHELTERS.length) state.gate = 'register';
  else if (state.gate !== 'register') state.gate = 'signin';
  const tabs = SHELTERS.length ? '<div class="chips"><button class="opt" data-act="gate" data-g="signin" aria-pressed="' + (state.gate === 'signin') + '">Sign in</button><button class="opt" data-act="gate" data-g="register" aria-pressed="' + (state.gate === 'register') + '">Register a shelter</button></div>' : '';
  let body;
  if (state.gate === 'register') {
    body = '<form class="form" id="reg-form" novalidate>' + shelterFields({}) +
      '<div><label class="lab" for="r-pw">Choose a passphrase (6 or more characters)</label><input id="r-pw" type="password" autocomplete="new-password"></div>' + termsBox() +
      '<p class="err" id="reg-err" hidden></p><button class="btn" type="submit">Create shelter account</button></form>';
  } else {
    body = '<form class="form" id="code-form" novalidate><div><label class="lab" for="s-pick">Shelter</label><select id="s-pick">' + SHELTERS.map((s) => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('') + '</select></div>' +
      '<div><label class="lab" for="s-pw">Passphrase</label><input id="s-pw" type="password" autocomplete="current-password"></div><p class="err" id="code-err" hidden>That passphrase does not match.</p><button class="btn" type="submit">Sign in</button></form>';
  }
  const how = '<details class="how"><summary>What does registering do right now?</summary><p>Tailwise cannot reach its server from here, so your shelter account, dogs and records are saved in this browser on this device only. Other people on other devices cannot see them. Your passphrase only locks this portal on this device. It is not strong protection, so do not reuse a real password.</p></details>';
  el.innerHTML = '<div class="panel" style="max-width:560px;width:100%;margin:0 auto"><div><h2>For shelters and rescues</h2><p class="lede" style="margin-top:8px">Create your shelter, import your dogs from a spreadsheet, and record why each one is still waiting. Adopters never see this area.</p></div>' + tabs + body + how + '</div>';
}
const termsBox = () => '<div class="terms"><b>Shelter terms</b><ul><li>Listings must be accurate. Urgent listings should be reconfirmed every day.</li><li>Upload only photos and records you are allowed to share. No identifiable people unless they agreed.</li><li>You can delete your shelter and its dogs at any time from the Shelter details tab.</li></ul><label><input type="checkbox" id="r-agree"> I agree to the shelter terms</label></div>';
function renderCloudGate(el) {
  if (state.gate !== 'register' && state.gate !== 'confirm' && state.gate !== 'reset') state.gate = 'signin';
  const tabs = '<div class="chips"><button class="opt" data-act="gate" data-g="signin" aria-pressed="' + (state.gate === 'signin') + '">Sign in</button><button class="opt" data-act="gate" data-g="register" aria-pressed="' + (state.gate !== 'signin') + '">Register a shelter</button></div>';
  let body;
  if (state.gate === 'confirm') body = '<div class="note"><b>Check your email.</b> We sent a link to ' + esc(state.pendingEmail || 'your address') + '. Open it to confirm your email, then sign in here. If you already have an account, sign in instead: no email is sent in that case.</div><div class="row-actions"><button class="btn" data-act="gate" data-g="signin">Go to sign in</button></div>';
  else if (state.gate === 'reset') body = '<div class="note"><b>If that email has an account, a reset link is on its way.</b> Open it, set a new password, then sign in.</div><div class="row-actions"><button class="btn" data-act="gate" data-g="signin">Go to sign in</button></div>';
  else if (state.gate === 'register') body = '<form class="form" id="reg-form" novalidate>' + shelterFields({}) +
    '<div><label class="lab" for="r-pw">Choose a password (8 or more characters)</label><input id="r-pw" type="password" autocomplete="new-password"></div><p class="help">You will sign in with the email above. Adopters see it as your public contact.</p>' + termsBox() +
    '<p class="err" id="reg-err" hidden></p><button class="btn" type="submit" id="reg-go">Create shelter account</button></form>';
  else body = '<form class="form" id="code-form" novalidate><div><label class="lab" for="s-email">Email</label><input id="s-email" type="email" autocomplete="username"></div>' +
    '<div><label class="lab" for="s-pw">Password</label><input id="s-pw" type="password" autocomplete="current-password"></div><p class="err" id="code-err" hidden></p><button class="btn" type="submit" id="code-go">Sign in</button><button class="linkbtn" type="button" data-act="forgot">Forgot password</button></form>';
  const how = '<details class="how"><summary>How shelters are verified</summary><p>Anyone can register, and new shelters show as not yet verified. Tailwise checks each organization\'s nonprofit registration or municipal license before marking it verified. Your dogs are visible to adopters while you wait.</p></details>';
  el.innerHTML = '<div class="panel" style="max-width:560px;width:100%;margin:0 auto"><div><h2>For shelters and rescues</h2><p class="lede" style="margin-top:8px">Create your shelter, import your dogs from a spreadsheet, and record why each one is still waiting. Adopters never see this area.</p></div>' + tabs + body + how + '</div>';
}
function shelterFields(s) {
  const v = (k) => esc(s[k] || '');
  return '<div><label class="lab" for="r-name">Organization name</label><input id="r-name" autocomplete="organization" value="' + v('name') + '"></div>' +
    '<div class="grid2"><div><label class="lab" for="r-kind">Type</label>' + sel('r-kind', s.kind || SHELTER_KINDS[0], SHELTER_KINDS) + '</div><div><label class="lab" for="r-zip">ZIP code</label><input id="r-zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="' + v('zip') + '"></div></div>' +
    '<div><label class="lab" for="r-addr">Street address (optional)</label><input id="r-addr" autocomplete="street-address" value="' + v('address') + '"></div>' +
    '<div class="grid2"><div><label class="lab" for="r-contact">Contact person</label><input id="r-contact" autocomplete="name" value="' + v('contact') + '"></div><div><label class="lab" for="r-email">Public email</label><input id="r-email" type="email" autocomplete="email" value="' + v('email') + '"></div></div>' +
    '<div><label class="lab" for="r-phone">Public phone (optional)</label><input id="r-phone" type="tel" autocomplete="tel" value="' + v('phone') + '"></div>' +
    '<p class="help">Adopters who send interest get your email, phone and address so they can reach you.</p>';
}
function readShelterForm() {
  const g = (id) => $(id).value.trim(), zip = g('r-zip').replace(/\D/g, ''), pt = zipPoint(zip);
  const o = { name: g('r-name'), kind: $('r-kind').value, zip, address: g('r-addr'), contact: g('r-contact'), email: g('r-email'), phone: g('r-phone'), lat: pt ? pt[0] : null, lon: pt ? pt[1] : null };
  let err = '';
  if (!o.name) err = 'Enter the organization name.'; else if (!pt) err = 'We could not find that ZIP code.'; else if (!o.contact) err = 'Enter a contact person.'; else if (!/^\S+@\S+\.\S+$/.test(o.email)) err = 'Enter a valid public email so adopters can reach you.';
  return { o, err };
}
async function registerShelter() {
  const { o, err } = readShelterForm(), pw = $('r-pw').value, e = $('reg-err');
  const fail = (m) => { e.textContent = m; e.hidden = false; };
  if (err) return fail(err); if (pw.length < (cloud.on ? 8 : 6)) return fail('Choose a password of at least ' + (cloud.on ? 8 : 6) + ' characters.'); if (!$('r-agree').checked) return fail('Agree to the shelter terms to continue.');
  if (cloud.on) {
    const btn = $('reg-go'); btn.disabled = true; btn.textContent = 'Creating…';
    try {
      const r = await authSignUp(o.email, pw, { org: o });
      if (r && r.access_token) { setSess(r); await afterSignIn(); state.sTab = 'import'; $('app').classList.add('wide'); renderShelters(); window.scrollTo({ top: 0 }); toast('Shelter created. Start by importing your dogs.'); }
      else { state.pendingEmail = o.email; state.gate = 'confirm'; renderShelters(); }
    } catch (x) { btn.disabled = false; btn.textContent = 'Create shelter account'; fail(x.message || 'Could not create the account.'); }
    return;
  }
  const salt = uid(); { const sid = shelterId(); o.id = sid.id; o.cid = sid.cid; } o.salt = salt; o.hash = await hashPw(pw, salt); o.created = nowStamp(); o.verified = false;
  SHELTERS.push(o); MY_SHELTER = o.id; state.gate = 'signin'; state.auth = true; state.sTab = 'import'; persist(); buildQueue(); updateBadges(); $('app').classList.add('wide'); renderShelters(); window.scrollTo({ top: 0 });
  toast('Shelter created. Start by importing your dogs.');
}
async function signInShelter() {
  if (cloud.on) {
    const e = $('code-err'), btn = $('code-go'); e.hidden = true; btn.disabled = true; btn.textContent = 'Signing in…';
    try { await authSignIn($('s-email').value.trim(), $('s-pw').value); await afterSignIn(); state.sTab = 'listings'; $('app').classList.add('wide'); renderShelters(); window.scrollTo({ top: 0 }); }
    catch (x) { btn.disabled = false; btn.textContent = 'Sign in'; e.textContent = /confirm/i.test(x.message) ? 'Confirm your email first: open the link we sent you.' : /invalid/i.test(x.message) ? 'That email and password do not match.' : x.message; e.hidden = false; }
    return;
  }
  const s = SHELTERS.filter((x) => x.id === +$('s-pick').value)[0]; if (!s) return;
  const ok = (await hashPw($('s-pw').value, s.salt)) === s.hash;
  if (!ok) { $('code-err').hidden = false; return; }
  MY_SHELTER = s.id; state.auth = true; state.sTab = 'listings'; updateBadges(); $('app').classList.add('wide'); renderShelters(); window.scrollTo({ top: 0 });
}
async function saveShelterProfile() {
  const { o, err } = readShelterForm(), e = $('pf-err'); if (err) { e.textContent = err; e.hidden = false; return; }
  Object.assign(shelter(MY_SHELTER), o); persist(); buildQueue(); renderShelters(); toast('Shelter details saved.');
}
function profileHTML() {
  const s = shelter(MY_SHELTER);
  return '<div class="panel"><div><h3>Shelter details</h3><p class="help" style="margin-top:4px">Shown to adopters on your dogs and in the contact details they get after sending interest.</p></div><form class="form" id="pf-form" novalidate>' + shelterFields(s) + '<p class="err" id="pf-err" hidden></p><button class="btn" type="submit">Save details</button></form></div>' +
    '<div class="panel"><h3>Verification</h3><p class="help">' + (s.verified ? 'Verified. Tailwise checked your organization.' : 'Not verified yet. Tailwise checks your nonprofit registration or municipal license, then marks your shelter verified.') + '</p></div>' +
    '<div class="panel"><h3>Delete this shelter</h3><p class="help">' + (cloud.on ? 'Removes the shelter, its dogs and outcomes from Tailwise. Your login stays, so you can register again. Records saved on this device are removed too.' : 'Removes the shelter, its dogs, records and outcomes from this device.') + '</p>' +
    (state.wipe ? '<div class="note"><b>Delete ' + esc(s.name) + ' and all its dogs from this device? This cannot be undone.</b></div><div class="row-actions"><button class="btn warn" data-act="wipe-go">Yes, delete everything</button><button class="btn ghost" data-act="wipe-no">Cancel</button></div>' : '<div class="row-actions"><button class="btn ghost" data-act="wipe-ask">Delete this shelter</button></div>') + '</div>';
}
const mineSorted = () => DOGS.filter((d) => d.sid === MY_SHELTER).sort((a, b) => { const x = dLeft(a), y = dLeft(b); return (x === null ? 9999 : x) - (y === null ? 9999 : y) || b.age - a.age; });

function renderDash(el) {
  const sh = shelter(MY_SHELTER), mine = mineSorted(), urg = mine.filter(isUrgent), stale = urg.filter((d) => daysSince(d.confirmed) >= 2);
  const inbox = myInquiries(), newq = inbox.filter((q) => q.status === 'new');
  const tabs = [['listings', 'Listings'], ['cases', 'Open cases'], ['area', 'Area insights'], ['inbox', 'Inbox' + (newq.length ? ' (' + newq.length + ')' : '')], ['outcomes', 'Outcomes'], ['import', 'Import dogs'], ['profile', 'Shelter details']];
  let content = '';
  if (state.sTab === 'listings') content = listingsHTML(mine, stale);
  else if (state.sTab === 'cases') content = casesHTML();
  else if (state.sTab === 'area') content = areaHTML();
  else if (state.sTab === 'inbox') content = inboxHTML(inbox);
  else if (state.sTab === 'outcomes') content = outcomesHTML();
  else if (state.sTab === 'profile') content = profileHTML();
  else content = importHTML();
  el.innerHTML = '<div class="panel tight"><div class="row-head"><h2>' + esc(sh.name) + '</h2><button class="linkbtn" data-act="signout">Sign out</button></div><span class="chip plain">' + (sh.verified ? 'Verified' : 'Not verified yet') + '</span>' + (cloud.on ? '<p class="help" id="syncchip">' + esc(cloud.syncMsg || 'Changes save to Tailwise automatically') + '</p>' : '<p class="help">Saved in this browser on this device. Adopters on other devices cannot see your dogs.</p>') + '</div>' +
    '<div class="stats"><div class="stat"><b>' + mine.filter((d) => d.status !== 'hold').length + '</b><span>Active listings</span></div><div class="stat"><b>' + urg.length + '</b><span>On the euthanasia list</span></div>' +
    '<div class="stat' + (stale.length ? ' alert' : '') + '"><b>' + stale.length + '</b><span>Need reconfirming</span></div><div class="stat"><b>' + newq.length + '</b><span>New interest</span></div></div>' +
    '<div class="subtabs" role="tablist">' + tabs.map((t) => '<button class="subtab" data-act="s-tab" data-t="' + t[0] + '" aria-current="' + (state.sTab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>' + content;
  if (state.sTab === 'import') renderImportOut();
}
function listingsHTML(mine, stale) {
  const rows = mine.map((d) => {
    const n = dLeft(d), q = state.inquiries.filter((x) => x.dogId === d.id).length, cf = daysSince(d.confirmed), exp = isExpired(d);
    const confirming = state.confirming === d.id;
    return '<div class="row' + (n !== null && n >= 0 ? ' urgent' : '') + '"><div class="row-head"><h3>' + esc(d.name) + '</h3><span class="facts">' + d.w + ' lb · ' + ageText(d.age) + '</span></div>' +
      '<div class="traits"><span class="stage">' + esc(stage(d).label) + '</span>' + (n !== null && n >= 0 ? '<span class="pill inline">Urgent · ' + leftText(n) + '</span>' : '') +
      (exp ? '<span class="chip warn">Date passed</span>' : '') + (d.status === 'hold' ? '<span class="chip warn">On hold</span>' : '') + '<span class="chip plain">' + esc(careLabel(careLevel(d))) + '</span></div>' +
      '<span class="help">' + d.recs.length + ' record' + (d.recs.length === 1 ? '' : 's') + ' · ' + d.hist.length + ' history entr' + (d.hist.length === 1 ? 'y' : 'ies') + ' · ' + q + ' interested · confirmed ' + agoText(d.confirmed) + '</span>' +
      (exp ? '<p class="err">The euthanasia date has passed. Update the date, or close the listing.</p>' : n !== null && cf >= 2 ? '<p class="err">Reconfirm today. Urgent listings should be confirmed every day.</p>' : '') +
      '<div class="row-actions">' + (confirming ? '<span class="help" style="flex-basis:100%">How did this listing end?</span><button class="btn small warn" data-act="adopt-kind" data-kind="adopted" data-id="' + d.id + '">Adopted</button><button class="btn small warn" data-act="adopt-kind" data-kind="fostered" data-id="' + d.id + '">Fostered</button><button class="btn small warn" data-act="adopt-kind" data-kind="transferred" data-id="' + d.id + '">Transferred to a rescue</button><button class="btn small ghost" data-act="adopt-no">Cancel</button>' :
      '<button class="btn small" data-act="edit" data-id="' + d.id + '">Edit</button><button class="btn small ghost" data-act="reconfirm" data-id="' + d.id + '">Reconfirm today</button>' +
      '<button class="btn small ghost" data-act="preview" data-id="' + d.id + '">Preview</button><button class="btn small ghost" data-act="hold" data-id="' + d.id + '">' + (d.status === 'hold' ? 'Resume listing' : 'Put on hold') + '</button><button class="btn small ghost" data-act="adopt" data-id="' + d.id + '">Close listing</button>') + '</div></div>';
  }).join('');
  return '<div class="row-actions"><button class="btn" data-act="add-dog">Add a dog</button><button class="btn ghost" data-act="s-tab" data-t="import">Import from a file</button>' +
    (stale.length ? '<button class="btn ghost" data-act="reconfirm-all">Reconfirm all urgent (' + stale.length + ')</button>' : '') + '</div>' +
    (mine.length ? '<div class="cols">' + rows + '</div>' : '<div class="panel"><h3>Get your first dogs listed</h3><ol class="steps"><li><b>Import a spreadsheet.</b> Export your animals from your shelter software, or fill in our template. The Import tab explains every column.</li><li><b>Record why each dog is waiting.</b> Open cases lets you confirm or correct the reasons.</li><li><b>Keep urgent dogs confirmed.</b> Adopters see when a listing was last reconfirmed.</li></ol><div class="row-actions"><button class="btn" data-act="s-tab" data-t="import">Import dogs</button><button class="btn ghost" data-act="add-dog">Add one dog</button></div></div>') +
    '';
}
function inboxHTML(inbox) {
  if (!inbox.length) return '<div class="panel empty"><h3>No interest yet.</h3><p>Tailwise cannot deliver messages across devices yet, so adopters contact you by email or phone from the details in your shelter profile. Interest sent on this device appears here.</p></div>';
  return '<div class="cols">' + inbox.map((q) => {
    const d = dogById(q.dogId), n = dLeft(d);
    return '<div class="row' + (n !== null && n >= 0 ? ' urgent' : '') + '"><div class="row-head"><h3>' + esc(d.name) + '</h3><span class="chip' + (q.status === 'new' ? '' : ' plain') + '">' + (q.status === 'new' ? 'New' : q.status === 'invited' ? 'Invited to meet' : 'Handled') + '</span></div>' +
      '<div class="traits"><span class="chip plain">' + esc(q.intent) + '</span>' + (n !== null && n >= 0 ? '<span class="pill inline">' + leftText(n) + '</span>' : '') + '</div>' +
      '<dl class="kv"><dt>From</dt><dd>' + esc(q.name) + '</dd><dt>Contact</dt><dd>' + esc(q.contact) + '</dd><dt>Sent</dt><dd>' + esc(fmtDate(q.date.slice(0, 10))) + '</dd>' + (q.msg ? '<dt>Message</dt><dd>' + esc(q.msg) + '</dd>' : '') + '</dl>' +
      '<div class="row-actions">' + (q.status === 'new' ? '<button class="btn small" data-act="invite" data-id="' + q.id + '">Invite to meet</button><button class="btn small ghost" data-act="handled" data-id="' + q.id + '">Mark handled</button>' : '') +
      '<button class="btn small ghost" data-act="preview" data-id="' + d.id + '">Open profile</button></div></div>';
  }).join('') + '</div>';
}
const RETURN_REASONS = ['Allergies', 'Housing or landlord', 'Behavior', 'Medical needs or cost', 'Schedule or time', 'Other pet conflict', 'Family change', 'Other'];
const b01 = (v) => (v === true ? 1 : v === false ? 0 : '');
const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const OUT_COLS = ['outcome_id', 'adopted_on', 'returned', 'days_to_return', 'return_reason', 'home', 'energy', 'kids', 'cats', 'dogs', 'care_ok', 'size_pref', 'stairs', 'budget', 'experience', 'mode', 'alone_hours', 'day_text_len',
  'dog_age', 'dog_weight', 'dog_sex', 'dog_energy', 'dog_apt_ok', 'dog_kids_ok', 'dog_cats_ok', 'dog_dogs_ok', 'dog_care_level', 'dog_conditions', 'dog_meds', 'dog_urgent', 'dog_days_at_shelter', 'dog_monthly_cost', 'dog_fee_sponsored', 'rule_fit_score',
  'yard', 'sleep', 'work', 'meals_home', 'other_pets', 'older_adult', 'kids_under5', 'consent', 'dog_barrier_count', 'dog_barrier_max'].concat(BARRIER_TYPES.map((t) => 'b_' + bslug(t)));
function outcomeRow(o) {
  const a = o.adopter || {}, g = o.dog || {};
  const ret = o.status === 'returned' ? 1 : o.status === 'kept' ? 0 : '';
  /* adopter answers are exported only when the adopter agreed to share them */
  const A = a.consent ? a : {}, bm = g.bar || {}, bv = Object.keys(bm).map((k) => bm[k]);
  return [o.id, o.date, ret, o.status === 'returned' ? o.days : '', o.status === 'returned' ? o.reason : '', A.home, A.energy, b01(A.kids), b01(A.cats), b01(A.dogs), A.care, A.size, b01(A.stairs), A.budget, A.experience, A.mode, A.alone, a.consent ? a.dayLen : '',
    g.age, g.w, g.sex, g.energy, b01(g.apt), b01(g.kids), b01(g.cats), b01(g.dogs), g.care, g.cond, g.meds, g.urgent, g.stay, g.monthly, g.fee, o.fit,
    b01(A.yard), A.sleep, A.work, A.meals, A.pets, b01(A.older), b01(A.u5), a.consent ? 1 : 0, bv.length, bv.length ? Math.max.apply(null, bv) : 0].concat(BARRIER_TYPES.map((t) => bm[bslug(t)] || 0)).map(csvCell).join(',');
}
function outcomesHTML() {
  const list = state.outcomes.filter((o) => o.sid === MY_SHELTER), adopted = list.filter((o) => o.kind === 'adopted');
  const known = adopted.filter((o) => o.status !== 'unknown'), ret = adopted.filter((o) => o.status === 'returned');
  const rows = list.slice().reverse().map((o) => {
    const since = Math.max(0, -(daysFrom(o.date) || 0)), isA = o.kind === 'adopted';
    return '<div class="row"><div class="row-head"><h3>' + esc(o.dogName) + '</h3><span class="chip' + (isA ? '' : ' plain') + '">' + esc(cap1(o.kind)) + '</span></div>' +
      '<span class="help">Closed ' + esc(fmtDate(o.date)) + ' · ' + since + ' day' + (since === 1 ? '' : 's') + ' ago' + (o.fit != null ? ' · fit score then ' + o.fit + '%' : ' · no adopter details were attached') + '</span>' +
      (isA ? '<div class="grid2"><div><label class="lab" for="os-' + o.id + '">Follow-up</label><select id="os-' + o.id + '" data-of="status" data-oid="' + o.id + '">' +
        [['unknown', 'Not checked yet'], ['kept', 'Still home'], ['returned', 'Returned']].map((x) => '<option value="' + x[0] + '"' + (o.status === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
        (o.status === 'returned' ? '<div><label class="lab" for="or-' + o.id + '">Main reason</label><select id="or-' + o.id + '" data-of="reason" data-oid="' + o.id + '"><option value="">Choose one</option>' + RETURN_REASONS.map((r) => '<option' + (o.reason === r ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div>' +
        '<div><label class="lab" for="od-' + o.id + '">Days after adoption</label><input id="od-' + o.id + '" type="number" min="0" inputmode="numeric" data-of="days" data-oid="' + o.id + '" value="' + esc(o.days) + '"></div>' : '') + '</div>' : '<p class="help">Only adoptions are used for training.</p>') + '</div>';
  }).join('');
  const csv = [OUT_COLS.join(',')].concat(adopted.map(outcomeRow)).join('\n');
  return '<div class="panel"><div><h3>Outcomes</h3><p class="lede" style="margin-top:6px">Closing a listing keeps an anonymous record of the match: what the adopter told the guide and what the dog is like. A follow-up at 30 and 90 days, still home or returned, is what a model can learn from. No names or contact details are kept here.</p></div>' +
    '<div class="stats"><div class="stat"><b>' + adopted.length + '</b><span>Adoptions recorded</span></div><div class="stat"><b>' + known.length + '</b><span>With a known result</span></div><div class="stat"><b>' + ret.length + '</b><span>Returned</span></div></div>' +
    '<p class="note">A first model needs roughly 500 known results with at least 50 returns, ideally from several shelters. Until then the app uses the transparent matching rules. This is the table that will train the model.</p></div>' +
    (list.length ? '<div class="cols">' + rows + '</div>' : '<div class="panel empty"><h3>No outcomes yet.</h3><p>Close a listing as Adopted from the Listings tab. Interest sent by adopters before that is attached automatically.</p></div>') +
    (adopted.length ? '<div class="panel"><h3>Training table</h3><p class="help">One row per adoption. Copy it into a CSV file for the training script.</p><textarea class="mono" id="csv-text" readonly>' + esc(csv) + '</textarea><div class="row-actions"><button class="btn small" data-act="copy-csv">Copy CSV</button></div></div>' : '');
}
function legacyHTML() {
  const L = state.legacy; if (!cloud.on || !L || !L.dogs.length) return '';
  return '<div class="panel"><h3>Dogs saved only on this device</h3><p class="help">From before Tailwise had a server, ' + L.dogs.length + ' dog' + (L.dogs.length === 1 ? ' is' : 's are') + ' still stored in this browser. Upload them to ' + esc(shelter(MY_SHELTER).name) + ', or discard them.</p><div class="row-actions"><button class="btn" data-act="legacy-up">Upload ' + L.dogs.length + ' to Tailwise</button><button class="btn ghost" data-act="legacy-drop">Discard them</button></div></div>';
}
function importHTML() {
  const steps = '<ol class="steps"><li><b>Get the template.</b> Copy it, paste it into a spreadsheet, and replace the example row. Or export from your shelter software: we match common column names for you.</li><li><b>Fill it in.</b> Only Name, Weight and Age are required. The more you fill in, especially Barriers, the more useful the listing and the Insights are.</li><li><b>Add the file</b> below, or paste the rows.</li><li><b>Check the preview.</b> Fix any column matches, read the warnings, and see which rows were skipped and why.</li><li><b>Import.</b> You can edit every dog afterwards and add photos and medical records.</li></ol>';
  const guide = '<details class="how"><summary>Column guide: what every column means</summary><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Column</th><th>Needed</th><th>What to enter</th><th>Example</th></tr></thead><tbody>' + GUIDE.map((r) => '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>').join('') + '</tbody></table></div></details>';
  return legacyHTML() + '<div class="panel"><div><h3>Import dogs from a file</h3><p class="lede" style="margin-top:6px">Add many dogs at once from a CSV, TSV or JSON file, or from rows pasted out of a spreadsheet.</p></div>' + steps +
    '<div class="row-actions"><button class="btn small" data-act="tpl-copy">Copy template</button><button class="btn small ghost" data-act="tpl-dl">Download template</button><button class="btn small ghost" data-act="tpl-load">Load the example to preview</button></div>' + guide + '</div>' +
    '<div class="panel"><label class="drop" id="imp-drop"><input type="file" id="imp-file" accept=".csv,.tsv,.txt,.json" class="sr"><b>Choose a CSV or JSON file</b><span>or drag it here. Up to 500 dogs and 2 MB at a time.</span></label>' +
    '<div><label class="lab" for="imp-text">Or paste rows copied from a spreadsheet</label><textarea class="mono" id="imp-text" placeholder="Name,Breed,Weight (lb),Age,..."></textarea></div>' +
    '<div class="row-actions"><button class="btn small" data-act="imp-read">Read pasted rows</button><button class="btn small ghost" data-act="imp-clear">Clear</button></div>' +
    '<p class="err" id="imp-err" hidden></p>' +
    '<details class="how"><summary>What about PDFs, lab reports and x-rays?</summary><p>Those are attached to each dog as files. After importing, open a dog with Edit, then Medical records. Images and text files can be previewed by adopters. Other file types are stored with the dog. Text files with dated lines can also add entries to the history.</p></details></div>' +
    '<div id="imp-out" class="list"></div>';
}
function renderImportOut() {
  const out = $('imp-out'), imp = state.imp; if (!out) return;
  if (!imp) { out.innerHTML = ''; return; }
  const res = imp.rows.map((r, i) => Object.assign({ i }, rowToDog(imp.map, r)));
  const good = res.filter((r) => !r.errors.length), bad = res.filter((r) => r.errors.length);
  imp.good = good.map((r) => r.dog);
  const opts = (sel) => '<option value="">Skip this column</option>' + FIELDS.map((f) => '<option value="' + f.k + '"' + (f.k === sel ? ' selected' : '') + '>' + f.label + '</option>').join('');
  const mapRows = imp.headers.map((h, i) => '<div class="maprow"><div style="min-width:0"><b>' + esc(h) + '</b><div class="help">' + esc(imp.rows.slice(0, 2).map((r) => r[i] || '').filter(Boolean).join(' | ').slice(0, 70)) + '</div></div><div><label class="sr" for="map-' + i + '">Field for ' + esc(h) + '</label><select class="mapsel" id="map-' + i + '" data-map="' + i + '">' + opts(imp.map[i]) + '</select></div></div>').join('');
  const prev = good.slice(0, 8).map((r) => { const d = r.dog; return '<tr><td><b>' + esc(d.name) + '</b></td><td>' + d.w + ' lb</td><td>' + ageText(d.age) + '</td><td>' + esc(stage(d).label) + '</td><td>' + (d.deadline ? esc(fmtDate(d.deadline)) : '') + '</td><td>' + esc(d.med.cond.join(', ')) + '</td><td>' + esc(d.med.meds.join(', ')) + '</td><td>' + d.barriers.length + '</td><td>' + esc(r.warns.join('; ')) + '</td></tr>'; }).join('');
  const hasDl = good.some((r) => r.dog.deadline), ex = good.filter((r) => /^example\b/i.test(r.dog.name)).length;
  out.innerHTML = '<div class="panel"><h3>Check the column matches</h3><p class="help">' + esc(imp.fileName) + ' · ' + imp.rows.length + ' row' + (imp.rows.length === 1 ? '' : 's') + (imp.over ? ' (first 500 only)' : '') + '</p>' +
    '<div>' + mapRows + '</div></div>' +
    '<div class="panel"><h3>' + good.length + ' dog' + (good.length === 1 ? '' : 's') + ' ready to import</h3>' +
    (good.length ? '<div class="tablewrap"><table><thead><tr><th>Name</th><th>Weight</th><th>Age</th><th>Stage</th><th>Deadline</th><th>Conditions</th><th>Medications</th><th>Reasons</th><th>Notes</th></tr></thead><tbody>' + prev + '</tbody></table></div>' + (good.length > 8 ? '<p class="help">Showing the first 8.</p>' : '') : '<p class="help">Match the Name, Weight and Age columns above to continue.</p>') +
    (bad.length ? '<div class="note"><b>' + bad.length + ' row' + (bad.length === 1 ? '' : 's') + ' skipped.</b> ' + bad.slice(0, 6).map((r) => 'Row ' + (r.i + 2) + (r.name ? ' (' + esc(r.name) + ')' : '') + ': ' + r.errors.join(', ')).join('. ') + (bad.length > 6 ? '. And more.' : '.') + '</div>' : '') +
    (ex ? '<p class="note"><b>' + ex + ' row' + (ex === 1 ? ' is' : 's are') + ' the template example.</b> Delete the row that starts with EXAMPLE before importing real dogs.</p>' : '') + '<div class="terms"><label><input type="checkbox" id="imp-ok"> I confirm these listings are accurate' + (hasDl ? '. Dogs with a euthanasia date will show a countdown to adopters.' : '.') + '</label></div>' +
    '<p class="err" id="imp-go-err" hidden>Tick the box to confirm the listings are accurate.</p>' +
    '<button class="btn" data-act="imp-go"' + (good.length ? '' : ' disabled') + '>Import ' + good.length + ' dog' + (good.length === 1 ? '' : 's') + '</button></div>';
}
function loadImport(text, name) {
  const err = $('imp-err'); err.hidden = true;
  try {
    const t = text.trim(); if (!t) throw new Error('There is nothing to read yet. Choose a file or paste rows.');
    const rows = /^[\[{]/.test(t) ? parseJSONTable(t) : parseDelimited(text);
    if (rows.length < 2) throw new Error('Add a header row and at least one dog.');
    const body = rows.slice(1);
    state.imp = { headers: rows[0].map((h) => String(h).trim()), rows: body.slice(0, 500), over: body.length > 500, map: autoMap(rows[0]), fileName: name };
    renderImportOut();
  } catch (e) { state.imp = null; renderImportOut(); err.textContent = 'Could not read that: ' + (e.message || 'unknown problem') + '.'; err.hidden = false; }
}
async function importFile(f) {
  if (!f) return;
  if (f.size > 2 * 1048576) { const e = $('imp-err'); e.textContent = 'That file is over 2 MB. Split it into smaller files.'; e.hidden = false; return; }
  loadImport(await f.text(), f.name);
}
function doImport() {
  const imp = state.imp; if (!imp || !imp.good || !imp.good.length) return;
  if (!$('imp-ok').checked) { $('imp-go-err').hidden = false; return; }
  imp.good.forEach((d) => { assignId(d); DOGS.push(d); });
  const n = imp.good.length; state.imp = null; state.sTab = 'listings'; persist(); updateBadges(); renderShelters();
  toast('Imported ' + n + ' dog' + (n === 1 ? '' : 's') + '. Open Edit on each to add photos and records.');
}
