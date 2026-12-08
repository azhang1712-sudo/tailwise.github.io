'use strict';

/* ---------- profile, summary and guide chat ---------- */
const ENERGY_L = { 1: 'Couch and short walks', 2: 'Daily walks', 3: 'Hikes and runs' };
const CARE_L = { 0: 'Healthy dog only', 1: 'Routine meds are fine', 2: 'Ongoing care is fine' };
const SLEEP_L = { early: 'Early to bed, early to rise', standard: 'Standard sleep schedule', late: 'Night owl' };
const WORK_L = { home: 'Work from home', hybrid: 'Hybrid schedule', office: 'Full day away', long: 'Away 10+ hours', night: 'Night shifts' };
const WORK_ALONE = { home: 1, hybrid: 4, office: 8, long: 11, night: 8 };
const FAMILY_L = { u5: 'Child under 5', k12: 'Child 5 to 12', teen: 'Teenager', older: 'Older adult' };
const PETS_L = { dogs: 'Another dog', cats: 'A cat', other: 'Other animals' };
const MEAL_L = ['breakfast', 'lunch', 'dinner'];
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const setIn = (arr, v, on) => { const i = arr.indexOf(v); if (on && i < 0) arr.push(v); if (!on && i > -1) arr.splice(i, 1); };

/* kids, cats and dogs are derived from the household answers */
function recomputeFlags() {
  const p = state.profile, k = p.known;
  p.kids = p.family.indexOf('u5') > -1 || p.family.indexOf('k12') > -1;
  p.cats = p.pets.indexOf('cats') > -1; p.dogs = p.pets.indexOf('dogs') > -1;
  k.kids = !!k.family; k.cats = !!k.pets; k.dogs = !!k.pets;
}
function migrateProfile() {
  const p = state.profile, k = p.known;
  ['family', 'pets', 'meals'].forEach((f) => { if (!Array.isArray(p[f])) p[f] = []; });
  if (k.kids && !k.family) { k.family = true; if (p.kids) setIn(p.family, 'k12', true); }
  if ((k.cats || k.dogs) && !k.pets) { k.pets = true; if (p.cats) setIn(p.pets, 'cats', true); if (p.dogs) setIn(p.pets, 'dogs', true); }
  if (p.yard === undefined) p.yard = null; if (!p.sleep) p.sleep = ''; if (!p.work) p.work = '';
  p.consent = !!p.consent; p.done = !!p.done; recomputeFlags();
}

/* what the person has told us */
function summaryItems() {
  const p = state.profile, k = p.known, o = [];
  if (k.zip) o.push(['zip', 'ZIP ' + p.zip]);
  if (k.radius) o.push(['radius', 'Within ' + p.radius + ' mi']);
  if (k.home) o.push(['home', p.home === 'apt' ? 'Apartment or condo' : p.yard === true ? 'House with a yard' : p.yard === false ? 'House without a yard' : 'House']);
  if (k.family) { if (p.family.length) p.family.forEach((f) => o.push(['family:' + f, FAMILY_L[f]])); else o.push(['family', 'Adults only']); }
  if (k.pets) { if (p.pets.length) p.pets.forEach((f) => o.push(['pets:' + f, PETS_L[f]])); else o.push(['pets', 'No other pets']); }
  if (k.sleep && p.sleep) o.push(['sleep', SLEEP_L[p.sleep]]);
  if (k.meals && p.meals.length) o.push(['meals', 'Home for ' + p.meals.join(', ')]);
  if (k.work && p.work) o.push(['work', WORK_L[p.work]]);
  if (k.alone) o.push(['alone', 'Dog alone about ' + p.alone + ' hrs']);
  if (k.energy) o.push(['energy', ENERGY_L[p.energy]]);
  if (k.care) o.push(['care', CARE_L[p.care]]);
  if (k.mode) o.push(['mode', { adopt: 'Adopt', foster: 'Foster', either: 'Adopt or foster' }[p.mode]]);
  if (k.day && p.day) o.push(['day', 'Your day, in your words']);
  if (k.size) o.push(['size', p.size === 'any' ? 'Any size' : cap1(p.size) + ' dogs']);
  if (k.stairs) o.push(['stairs', p.stairs ? 'Stairs at home' : 'No stairs']);
  if (k.budget) o.push(['budget', '$' + p.budget + ' a month for care']);
  if (k.experience) o.push(['experience', { first: 'First dog', some: 'Some experience', experienced: 'Experienced' }[p.experience]]);
  p.notes.forEach((n, i) => o.push(['note:' + i, 'Note: ' + n]));
  return o;
}
function forget(key) {
  const p = state.profile, k = p.known;
  if (key.indexOf('note:') === 0) p.notes.splice(+key.slice(5), 1);
  else if (key.indexOf('family:') === 0) { setIn(p.family, key.slice(7), false); if (!p.family.length) delete k.family; }
  else if (key.indexOf('pets:') === 0) { setIn(p.pets, key.slice(5), false); if (!p.pets.length) delete k.pets; }
  else if (key === 'family') { p.family = []; delete k.family; }
  else if (key === 'pets') { p.pets = []; delete k.pets; }
  else if (key === 'meals') { p.meals = []; delete k.meals; }
  else if (key === 'work') { p.work = ''; delete k.work; }
  else if (key === 'home') { p.home = DEFAULTS.home; p.yard = null; delete k.home; }
  else { p[key] = Array.isArray(DEFAULTS[key]) ? [] : DEFAULTS[key]; delete k[key]; }
  recomputeFlags(); persist(); updateBadges(); renderChatSummary();
}
function renderChatSummary() {
  const wrap = $('prof-wrap'), sum = $('prof-sum'); if (!wrap || !sum) return;
  const items = summaryItems();
  wrap.hidden = !items.length;
  sum.innerHTML = items.map((x) => '<button type="button" class="sumchip" data-act="forget" data-k="' + esc(x[0]) + '" aria-label="Remove: ' + esc(x[1]) + '">' + esc(x[1]) + ' &times;</button>').join('');
}
function sanitizeUpdates(u) {
  const out = {}; if (!u || typeof u !== 'object') return out;
  if (/^\d{5}$/.test(String(u.zip == null ? '' : u.zip))) out.zip = String(u.zip);
  if (Number.isInteger(u.radius) && [10, 25, 50].indexOf(u.radius) > -1) out.radius = u.radius;
  if (u.home === 'apt' || u.home === 'house') out.home = u.home;
  if (Number.isInteger(u.energy) && u.energy >= 1 && u.energy <= 3) out.energy = u.energy;
  if (Number.isInteger(u.care) && u.care >= 0 && u.care <= 2) out.care = u.care;
  ['kids', 'cats', 'dogs', 'stairs', 'yard', 'u5', 'teen', 'older', 'otherpets'].forEach((k) => { if (typeof u[k] === 'boolean') out[k] = u[k]; });
  if (['small', 'medium', 'large', 'any'].indexOf(u.size) > -1) out.size = u.size;
  if (['first', 'some', 'experienced'].indexOf(u.experience) > -1) out.experience = u.experience;
  if (['adopt', 'foster', 'either'].indexOf(u.mode) > -1) out.mode = u.mode;
  if (['early', 'standard', 'late'].indexOf(u.sleep) > -1) out.sleep = u.sleep;
  if (WORK_L[u.work]) out.work = u.work;
  if (Number.isInteger(u.alone) && u.alone >= 0 && u.alone <= 14) out.alone = u.alone;
  if (typeof u.budget === 'number' && isFinite(u.budget) && u.budget >= 0 && u.budget <= 5000) out.budget = Math.round(u.budget);
  return out;
}
function applyUpdates(raw) {
  const u = sanitizeUpdates(raw), p = state.profile, k = p.known; let n = 0;
  if (u.work && !k.alone && u.alone === undefined) u.alone = WORK_ALONE[u.work];
  if ('kids' in u) { if (u.kids) { if (p.family.indexOf('u5') < 0 && p.family.indexOf('k12') < 0) p.family.push('k12'); } else { setIn(p.family, 'u5', false); setIn(p.family, 'k12', false); } k.family = true; n++; }
  if (u.u5) { setIn(p.family, 'u5', true); setIn(p.family, 'k12', false); k.family = true; n++; }
  if (u.teen) { setIn(p.family, 'teen', true); k.family = true; n++; }
  if (u.older) { setIn(p.family, 'older', true); k.family = true; n++; }
  if ('cats' in u) { setIn(p.pets, 'cats', u.cats); k.pets = true; n++; }
  if ('dogs' in u) { setIn(p.pets, 'dogs', u.dogs); k.pets = true; n++; }
  if (u.otherpets) { setIn(p.pets, 'other', true); k.pets = true; n++; }
  ['zip', 'radius', 'home', 'yard', 'energy', 'care', 'stairs', 'size', 'experience', 'mode', 'sleep', 'work', 'alone', 'budget'].forEach((f) => { if (f in u) { p[f] = u[f]; k[f] = true; n++; } });
  if (u.home === 'apt') p.yard = null;
  if (n) { recomputeFlags(); persist(); updateBadges(); renderChatSummary(); }
  return n;
}
function addDay(text) {
  const p = state.profile; p.day = ((p.day ? p.day + ' ' : '') + String(text).replace(/\s+/g, ' ').trim()).slice(0, 600); p.known.day = true; persist(); renderChatSummary();
}
function addNote(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80); const p = state.profile;
  if (!t || p.notes.length >= 6 || p.notes.some((x) => x.toLowerCase() === t.toLowerCase())) return false;
  p.notes.push(t); persist(); renderChatSummary(); return true;
}

/* reads typed text with simple rules, on this device */
function parseFree(text) {
  const t = text.toLowerCase(), u = {}; let m;
  if ((m = /\b(\d{5})\b/.exec(t))) u.zip = m[1];
  if ((m = /(\d+)\s*(?:mi\b|miles?)/.exec(t))) u.radius = +m[1] <= 15 ? 10 : +m[1] <= 35 ? 25 : 50;
  if (/apartment|condo|flat\b|studio|townhome/.test(t)) u.home = 'apt'; else if (/\bhouse\b|\byard\b|backyard/.test(t)) u.home = 'house';
  if (/no (?:back)?yard|without a (?:back)?yard|yardless/.test(t)) u.yard = false; else if (/fenced|\b(?:back)?yard\b/.test(t) && !/apartment|condo/.test(t)) u.yard = true;
  if (/couch|lazy|low energy|short walks|chill|calm|quiet/.test(t)) u.energy = 1; else if (/hik|\brun|jog|very active|high energy/.test(t)) u.energy = 3; else if (/daily walk|walks?\b|medium|moderate/.test(t)) u.energy = 2;
  if (/no kids|no children|without (kids|children)/.test(t)) u.kids = false; else if (/\b(kids?|child|children)\b/.test(t)) u.kids = true;
  if (/toddler|baby|infant|newborn|under (?:5|five)|preschool/.test(t)) u.u5 = true;
  if (/\bteen(?:s|ager|agers)?\b/.test(t)) u.teen = true;
  if (/grandm|grandp|elderly|older (?:adult|parent|relative)|my (?:mom|dad|mother|father) (?:lives|is living)/.test(t)) u.older = true;
  if (/no cats?|without (a )?cats?/.test(t)) u.cats = false; else if (/\b(cats?|kittens?)\b/.test(t)) u.cats = true;
  if (/no (other )?dogs|only dog/.test(t)) u.dogs = false; else if (/other dogs?|another dog|have (a |one |two |\d )?dogs?\b|second dog/.test(t)) u.dogs = true;
  if (/rabbit|bunny|bunnies|bird|parrot|hamster|guinea pig|reptile|lizard|snake|ferret|chickens?/.test(t)) u.otherpets = true;
  if (/healthy only|healthy dog|no meds|no medical/.test(t)) u.care = 0; else if (/ongoing|special needs|any medical|medical care is fine|heart|kidney|diabet/.test(t)) u.care = 2; else if (/\bmeds?\b|pills?|supplements?|routine/.test(t)) u.care = 1;
  if (/small (?:dog|breed|size)|little dog|lap dog|prefer(?:red)? small/.test(t)) u.size = 'small'; else if (/medium[- ]?(?:sized?|dog|breed)/.test(t)) u.size = 'medium'; else if (/(?:large|big|giant) (?:dog|breed)|prefer(?:red)? (?:large|big)/.test(t)) u.size = 'large';
  if (/no stairs|no steps|elevator|single.?story|\branch\b/.test(t)) u.stairs = false; else if (/stairs|(?:second|third|2nd|3rd)[\s-]?floor|walk-?up|upstairs/.test(t)) u.stairs = true;
  if ((m = /\$\s?(\d{2,4})/.exec(t))) u.budget = +m[1];
  if ((m = /(\d{1,2})\s*(?:hours?|hrs?)\b[^.]{0,30}?\b(?:alone|away|gone|at work|out of the house|by (?:himself|herself|themselves))/.exec(t)) || (m = /\b(?:alone|away|gone|out|at work)\b[^.\d]{0,25}?(\d{1,2})\s*(?:hours?|hrs?)/.exec(t))) u.alone = Math.min(14, +m[1]);
  else if (/work(?:s|ing)? from home (?:full.?time|every ?day|all (?:day|week))|home all day|fully remote/.test(t)) { u.alone = 1; u.work = 'home'; }
  if (/night shifts?|overnight shifts?|work nights/.test(t)) u.work = 'night'; else if (/hybrid|work(?:s|ing)? from home (?:a few|two|three|2|3|some|part)/.test(t)) u.work = 'hybrid';
  if (/night owl|stay up late|late to bed|go to bed late/.test(t)) u.sleep = 'late'; else if (/early (?:riser|bird|to bed)|up (?:at|by) (?:4|5|6)|wake (?:up )?(?:at|by) (?:4|5|6)/.test(t)) u.sleep = 'early';
  if (/first (time|dog)|never had|new to dogs/.test(t)) u.experience = 'first'; else if (/experienced|grew up with dogs|had dogs/.test(t)) u.experience = 'experienced';
  if (/\bfoster/.test(t) && /adopt/.test(t)) u.mode = 'either'; else if (/\bfoster/.test(t)) u.mode = 'foster'; else if (/\badopt/.test(t)) u.mode = 'adopt';
  return u;
}

/* the guide chat on step 5 */
const chat = { msgs: [], chips: [], started: false };
const CHAT_CHIPS = [{ label: 'We have stairs at home', text: 'We have stairs at home.' }, { label: 'First dog', text: 'This would be my first dog.' }, { label: 'About $100 a month for care', text: 'I can set aside about $100 a month for care.' }, { label: 'Nothing else', text: 'Nothing else.' }];
const botSay = (t) => { chat.msgs.push({ role: 'bot', text: t }); };
const userSay = (t) => { chat.msgs.push({ role: 'user', text: t }); };
function chatInit() {
  if (chat.started) return; chat.started = true;
  botSay("Anything else I should know? Describe a normal day with a dog in your own words: how long the dog would be alone, stairs, budget, size, a past dog that did not work out. I will add what I can to your profile and pass the rest to the shelter.");
  chat.chips = CHAT_CHIPS.slice();
}
function renderChat() {
  const log = $('chat-log'); if (!log) return;
  log.innerHTML = chat.msgs.map((m) => '<div class="msg ' + m.role + '"><div class="bub">' + esc(m.text) + '</div></div>').join('');
  log.scrollTop = log.scrollHeight;
  const cc = $('chat-chips'); if (cc) cc.innerHTML = chat.chips.map((c, i) => '<button type="button" class="opt sm" data-act="chip" data-i="' + i + '">' + esc(c.label) + '</button>').join('');
  renderChatSummary();
}
function chatReply(text) {
  const t = text.trim(), before = summaryItems().map((x) => x[0] + '|' + x[1]);
  if (/^(nothing|no|none|nope|that'?s (all|it)|i'?m good)\b/i.test(t) && t.length < 30) { botSay('Great. Check the summary below, then tap Show my matches.'); return; }
  const n = applyUpdates(parseFree(t)), long = t.length >= 40;
  let noted = false;
  if (long) addDay(t); else if (!n) noted = addNote(t);
  const added = summaryItems().filter((x) => before.indexOf(x[0] + '|' + x[1]) < 0 && x[0] !== 'day' && x[0].indexOf('note:') !== 0).map((x) => x[1]);
  let msg;
  if (added.length) msg = 'Added to your profile: ' + added.join(', ') + '.' + (long ? ' I also saved your words to pass to the shelter.' : '');
  else if (long) msg = "Thanks. I couldn't turn that into a setting, so I saved your words and will pass them to the shelter with your interest.";
  else if (noted) msg = 'Noted: "' + t.slice(0, 80) + '". I will pass that to the shelter.';
  else msg = "I didn't catch a detail I can use there. Try something like \"I work from home on Tuesdays\" or \"two cats, no stairs\".";
  botSay(msg + ' Anything else, or tap Show my matches.');
}
function sendUser(text, label) {
  text = String(text).slice(0, 600).trim(); if (!text) return;
  userSay(text); chatReply(text); renderChat();
}
function chatSubmit() {
  const el = $('chat-in'); if (!el) return; const text = el.value.trim(); if (!text) return;
  el.value = ''; sendUser(text); el.focus({ preventScroll: true });
}
function chipClick(i) {
  const c = chat.chips[i]; if (!c) return;
  chat.chips = chat.chips.filter((x, j) => j !== i); sendUser(c.text);
}
function goMatches() { state.swipeSet = null; state.profile.done = true; state.shelterFilter = null; buildQueue(); persist(); setView('deck'); }
/* ---------- front page quiz (5 steps) ---------- */
const quiz = { step: 0, zipDraft: null };
const QSTEPS = ['Your area', 'Home and household', 'Your day', 'Medical care', 'Anything else'];
const qopt = (k, v, label, on) => '<button type="button" class="opt" data-act="qtap" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + esc(label) + '</button>';
function qgroup(label, inner, hint) { return '<fieldset class="qg"><legend>' + esc(label) + '</legend>' + (hint ? '<p class="help">' + esc(hint) + '</p>' : '') + '<div class="chips">' + inner + '</div></fieldset>'; }
function quizBody() {
  const p = state.profile, k = p.known, s = quiz.step;
  if (s === 0) {
    const zv = quiz.zipDraft != null ? quiz.zipDraft : (k.zip ? p.zip : '');
    return '<h3>Where should we look?</h3><div class="qg"><label class="lab" for="zip" style="margin:0">Your ZIP code</label><div class="zipin"><input id="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" value="' + esc(zv) + '" placeholder="e.g. 47906"></div><p class="help">Only the ZIP, never a street address.</p></div>' +
      qgroup('How far could you travel?', [10, 25, 50].map((r) => qopt('radius', r, r + ' miles', p.radius === r)).join(''));
  }
  if (s === 1) {
    return '<h3>Home and household</h3>' +
      qgroup('Where you live', qopt('home', 'apt', 'Apartment or condo', k.home && p.home === 'apt') + qopt('home', 'yard', 'House with a yard', k.home && p.home === 'house' && p.yard === true) + qopt('home', 'noyard', 'House without a yard', k.home && p.home === 'house' && p.yard === false)) +
      qgroup('Who lives with you', qopt('family', 'none', 'Just adults', k.family && !p.family.length) + [['u5', 'Child under 5'], ['k12', 'Child 5 to 12'], ['teen', 'Teenager'], ['older', 'Older adult']].map((x) => qopt('family', x[0], x[1], p.family.indexOf(x[0]) > -1)).join(''), 'Tap everyone who applies.') +
      qgroup('Other pets', qopt('pets', 'none', 'No other pets', k.pets && !p.pets.length) + [['dogs', 'Dog'], ['cats', 'Cat'], ['other', 'Other animals']].map((x) => qopt('pets', x[0], x[1], p.pets.indexOf(x[0]) > -1)).join(''), 'Tap all that apply.');
  }
  if (s === 2) {
    return '<h3>Your day</h3>' +
      qgroup('Sleep schedule', ['early', 'standard', 'late'].map((v) => qopt('sleep', v, SLEEP_L[v], k.sleep && p.sleep === v)).join('')) +
      qgroup('You are usually home for', MEAL_L.map((v) => qopt('meals', v, cap1(v), p.meals.indexOf(v) > -1)).join(''), 'Dogs thrive on routine. Tap each meal you are usually home for.') +
      qgroup('Work hours', Object.keys(WORK_L).map((v) => qopt('work', v, WORK_L[v], k.work && p.work === v)).join(''), 'This sets how long a dog would be alone.') +
      qgroup('How active are your days?', [1, 2, 3].map((v) => qopt('act', v, ENERGY_L[v], k.energy && p.energy === v)).join(''));
  }
  if (s === 3) {
    return '<h3>Medical care</h3>' +
      qgroup('How much care could you take on?', [0, 1, 2].map((v) => qopt('care', v, [CARE_L[0], 'Routine meds or supplements', 'Ongoing medical care'][v], k.care && p.care === v)).join(''), 'Many older dogs only need a daily pill or a joint supplement. Dogs who need more care wait the longest, so every yes helps.') +
      qgroup('What are you open to?', [['adopt', 'Adopt'], ['foster', 'Foster'], ['either', 'Either']].map((x) => qopt('mode', x[0], x[1], k.mode && p.mode === x[0])).join(''), 'Fostering can get a dog out before time runs out.');
  }
  return '<h3>Anything else?</h3><div class="chat" style="display:flex;flex-direction:column;gap:10px"><div class="log" id="chat-log" role="log" aria-live="polite" aria-label="Conversation with the Tailwise guide"></div><div class="qchips" id="chat-chips"></div>' +
    '<form class="chat-form" id="chat-form" novalidate><label class="sr" for="chat-in">Your message</label><textarea id="chat-in" rows="2" maxlength="600" placeholder="For example: I work from home Tuesdays and Thursdays, otherwise I am out 8 to 5. Second-floor condo, one cat."></textarea><button class="btn" type="submit" id="chat-send">Send</button></form>' +
    '<p class="help">This guide reads your message with simple rules on your device. A model trained on real adoption outcomes will take over once there is enough data.</p></div>' +
    '<div id="prof-wrap" hidden><span class="eyebrow">What we have so far. Tap one to remove it.</span><div class="traits" id="prof-sum"></div></div>' +
    '<label class="consent"><input type="checkbox" id="q-consent"' + (p.consent ? ' checked' : '') + '><span>Help train the matching model. Use my answers, without my name or contact details, to learn which matches last. You can leave this off and still get matches.</span></label>';
}
function renderQuizBody(keepFocus) {
  const body = $('qbody'), a = document.activeElement, sel = a && a.dataset && a.dataset.act === 'qtap' ? '[data-act="qtap"][data-k="' + a.dataset.k + '"][data-v="' + a.dataset.v + '"]' : '';
  body.innerHTML = quizBody();
  if (quiz.step === 4) { chatInit(); renderChat(); }
  if (keepFocus && sel) { const n = body.querySelector(sel); if (n) n.focus({ preventScroll: true }); }
}
function renderQuiz() {
  $('qstep').textContent = 'Step ' + (quiz.step + 1) + ' of 5 · ' + QSTEPS[quiz.step];
  $('qbar').style.width = ((quiz.step + 1) / 5 * 100) + '%';
  $('qback').hidden = quiz.step === 0;
  $('qnext').textContent = quiz.step === 4 ? 'Show my matches' : 'Next';
  $('qerr').hidden = true; $('quiz-intro').hidden = quiz.step > 0;
  renderQuizBody(false);
}
function quizTap(k, v) {
  const p = state.profile, kn = p.known;
  if (k === 'radius') { p.radius = +v; kn.radius = true; }
  else if (k === 'home') { kn.home = true; if (v === 'apt') { p.home = 'apt'; p.yard = null; } else { p.home = 'house'; p.yard = v === 'yard'; } }
  else if (k === 'family' || k === 'pets') { const arr = p[k]; if (v === 'none') { arr.length = 0; kn[k] = true; } else { setIn(arr, v, arr.indexOf(v) < 0); if (arr.length) kn[k] = true; else delete kn[k]; } recomputeFlags(); }
  else if (k === 'sleep') { p.sleep = v; kn.sleep = true; }
  else if (k === 'meals') { setIn(p.meals, v, p.meals.indexOf(v) < 0); if (p.meals.length) kn.meals = true; else delete kn.meals; }
  else if (k === 'work') { p.work = v; kn.work = true; p.alone = WORK_ALONE[v]; kn.alone = true; }
  else if (k === 'act') { p.energy = +v; kn.energy = true; }
  else if (k === 'care') { p.care = +v; kn.care = true; }
  else if (k === 'mode') { p.mode = v; kn.mode = true; }
  persist(); updateBadges(); renderQuizBody(true);
}
function quizNext() {
  const p = state.profile;
  if (quiz.step === 0 && !(p.known.zip && zipPoint(p.zip))) { const e = $('qerr'); e.textContent = (quiz.zipDraft || '').length === 5 ? 'We could not find that ZIP code. Check it and try again.' : 'Enter your 5-digit US ZIP code.'; e.hidden = false; const z = $('zip'); if (z) z.focus(); return; }
  if (quiz.step === 4) { goMatches(); return; }
  quiz.step++; renderQuiz(); window.scrollTo({ top: 0 });
}
function quizBack() { if (quiz.step > 0) { quiz.step--; renderQuiz(); window.scrollTo({ top: 0 }); } }
