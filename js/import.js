'use strict';

/* ---------- parsing helpers for imports ---------- */
function parseDate(v) {
  v = String(v || '').trim(); if (!v) return '';
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v); if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(v);
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return y + '-' + pad(+m[1]) + '-' + pad(+m[2]); }
  const t = Date.parse(v); return isNaN(t) ? '' : iso(new Date(t));
}
function parseAge(v) {
  v = String(v == null ? '' : v).toLowerCase(); if (!v.trim()) return NaN;
  let y = 0, found = false, m = /(\d+(?:\.\d+)?)\s*(?:y|yr|yrs|year|years)/.exec(v);
  if (m) { y += parseFloat(m[1]); found = true; }
  m = /(\d+(?:\.\d+)?)\s*(?:mo|mos|month|months|m)\b/.exec(v); if (m) { y += parseFloat(m[1]) / 12; found = true; }
  m = /(\d+(?:\.\d+)?)\s*(?:w|wk|wks|week|weeks)\b/.exec(v); if (m) { y += parseFloat(m[1]) / 52; found = true; }
  if (!found) { const n = parseFloat(v); return n >= 0 ? n : NaN; }
  return Math.round(y * 10) / 10;
}
function parseTri(v) { v = String(v || '').trim().toLowerCase(); if (!v) return null; if (/^(y|yes|true|1|ok|good|x)/.test(v)) return true; if (/^(n|no|false|0|not|bad)/.test(v)) return false; return null; }
function parseEnergy(v) { v = String(v || '').toLowerCase(); if (/low|^1|couch|calm/.test(v)) return 1; if (/high|^3|active|run/.test(v)) return 3; if (/med|^2|moderate/.test(v)) return 2; return 0; }
const splitList = (v) => String(v || '').split(/[;|\n]+/).map((x) => x.trim()).filter(Boolean);
function histType(t) {
  t = t.toLowerCase();
  if (/euthan|urgent|deadline/.test(t)) return 'Urgent'; if (/intake|surrender|stray|found|transfer|arrived/.test(t)) return 'Intake';
  if (/surg|spay|neuter|dental|extract|removal/.test(t)) return 'Surgery'; if (/foster/.test(t)) return 'Foster';
  if (/behavior|evaluat|temperament|leash|kids|cats|reactive/.test(t)) return 'Behavior';
  if (/vet|exam|vaccin|lab|blood|x-?ray|medic|diagnos|treat/.test(t)) return 'Vet'; return 'Note';
}
function parseHistoryText(text) {
  const out = [];
  String(text || '').split(/\r?\n|\|/).forEach((line) => {
    const m = /^\s*(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*[:\-–,]?\s*(.+)$/.exec(line);
    if (m) { const dt = parseDate(m[1]); if (dt) out.push({ id: uid(), date: dt, type: histType(m[2]), text: m[2].trim() }); }
    else if (line.trim() && out.length) out[out.length - 1].text += ' ' + line.trim();
  });
  return out;
}
function parseDelimited(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '', c1 = first.split(',').length;
  const delim = first.split('\t').length > c1 ? '\t' : first.split(';').length > c1 ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim() !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}
function parseJSONTable(text) {
  let v = JSON.parse(text);
  if (!Array.isArray(v)) v = v.dogs || v.animals || v.data || v.records || [];
  if (!Array.isArray(v) || !v.length || typeof v[0] !== 'object') throw new Error('The JSON needs to be a list of dogs.');
  const headers = []; v.forEach((o) => Object.keys(o).forEach((k) => { if (headers.indexOf(k) < 0) headers.push(k); }));
  return [headers].concat(v.map((o) => headers.map((k) => { const x = o[k]; return x == null ? '' : Array.isArray(x) ? x.join('; ') : typeof x === 'object' ? JSON.stringify(x) : String(x); })));
}

const FIELDS = [
  { k: 'name', label: 'Name', syn: ['name', 'animalname', 'petname', 'dogname'] },
  { k: 'mix', label: 'Breed or mix', syn: ['breed', 'mix', 'primarybreed', 'breedmix'] },
  { k: 'w', label: 'Weight (lb)', syn: ['weight', 'weightlb', 'weightlbs', 'wt', 'currentweight'] },
  { k: 'age', label: 'Age', syn: ['age', 'ageyears', 'estimatedage', 'approxage', 'agey'] },
  { k: 'sex', label: 'Sex', syn: ['sex', 'gender'] },
  { k: 'intake', label: 'Intake date', syn: ['intakedate', 'arrivaldate', 'datein', 'intake', 'dateintaken', 'datearrived'] },
  { k: 'deadline', label: 'Euthanasia date', syn: ['euthanasiadate', 'euthdate', 'deadline', 'scheduleddate', 'euthanasiadeadline', 'ptsdate', 'listdate'] },
  { k: 'energy', label: 'Energy level', syn: ['energy', 'energylevel', 'activity', 'activitylevel'] },
  { k: 'kids', label: 'Good with kids', syn: ['goodwithkids', 'kids', 'children', 'goodwithchildren'] },
  { k: 'cats', label: 'Good with cats', syn: ['goodwithcats', 'cats', 'cat'] },
  { k: 'dogs', label: 'Good with dogs', syn: ['goodwithdogs', 'otherdogs', 'dogs'] },
  { k: 'apt', label: 'Apartment OK', syn: ['apartmentok', 'apartment', 'apartmentfriendly'] },
  { k: 'house', label: 'House-trained', syn: ['housetrained', 'housebroken', 'housetraining'] },
  { k: 'cond', label: 'Medical conditions', syn: ['conditions', 'diagnoses', 'medicalconditions', 'medicalnotes', 'healthnotes', 'health', 'diagnosis'] },
  { k: 'meds', label: 'Medications', syn: ['medications', 'meds', 'medication', 'currentmedications'] },
  { k: 'rabies', label: 'Rabies vaccine date', syn: ['rabies', 'rabiesdate', 'rabiesvaccine', 'rabiesvaccination'] },
  { k: 'dhpp', label: 'DHPP vaccine date', syn: ['dhpp', 'dhppdate', 'distemper', 'dapp', 'da2pp'] },
  { k: 'bord', label: 'Bordetella date', syn: ['bordetella', 'bordetelladate', 'kennelcough'] },
  { k: 'hw', label: 'Heartworm status', syn: ['heartworm', 'hwtest', 'heartwormstatus', 'heartwormtest'] },
  { k: 'alt', label: 'Spayed or neutered', syn: ['spayedneutered', 'altered', 'neutered', 'spayneuter', 'sterilized', 'spayed', 'fixed'] },
  { k: 'chip', label: 'Microchipped', syn: ['microchip', 'microchipped', 'chip'] },
  { k: 'bio', label: 'Story or description', syn: ['bio', 'description', 'story', 'about', 'behaviornotes', 'notes'] },
  { k: 'hist', label: 'History (dated lines)', syn: ['history', 'priorhistory', 'background', 'timeline'] },
  { k: 'monthly', label: 'Monthly care cost ($)', syn: ['monthlycarecost', 'monthlycost', 'monthlycare', 'carecost'] },
  { k: 'fee', label: 'Adoption fee sponsored', syn: ['feesponsored', 'feewaived', 'sponsored', 'feesponsor'] },
  { k: 'barriers', label: 'Why still waiting (barriers)', syn: ['barriers', 'whywaiting', 'reasons', 'barrier'] },
  { k: 'lviews', label: 'Listing views', syn: ['listingviews', 'views', 'pageviews'] },
  { k: 'lapps', label: 'Applications received', syn: ['applications', 'apps', 'applicationsreceived'] },
  { k: 'ldecl', label: 'Applications declined', syn: ['declined', 'declinedapplications', 'applicationsdeclined'] },
  { k: 'lnote', label: 'Listing note', syn: ['listingnote', 'listingnotes'] }
];
const SEV_WORDS = { minor: 1, low: 1, moderate: 2, medium: 2, major: 3, high: 3, severe: 3 };
/* "Age|3|Twelve and a half|Feature in a post; Medical cost|2|About $85 a month" -> barrier objects */
function parseBarriers(text, warns) {
  return String(text || '').split(/;|\n/).map((x) => x.trim()).filter(Boolean).map((part) => {
    const f = part.split('|').map((x) => x.trim());
    const hit = BARRIER_TYPES.filter((t) => t.toLowerCase() === (f[0] || '').toLowerCase())[0];
    if (!hit) warns.push('barrier "' + (f[0] || '').slice(0, 24) + '" is not on the list, saved as Other');
    const raw = String(f[1] || '').toLowerCase(), sev = SEV_WORDS[raw] || (+raw >= 1 && +raw <= 3 ? +raw : 0);
    if (!sev) warns.push('barrier "' + (f[0] || '').slice(0, 24) + '" had no severity 1 to 3, set to 2');
    const b = mkBar(hit || 'Other', sev || 2, (hit ? '' : (f[0] ? f[0] + '. ' : '')) + (f[2] || ''));
    if (f[3]) b.fix = f[3];
    return b;
  });
}
const norm = (h) => String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
function autoMap(headers) {
  const used = {}, out = headers.map(() => '');
  headers.forEach((h, i) => { const n = norm(h); FIELDS.some((f) => { if (!used[f.k] && f.syn.indexOf(n) > -1) { used[f.k] = 1; out[i] = f.k; return true; } return false; }); });
  headers.forEach((h, i) => { if (out[i]) return; const n = norm(h); FIELDS.some((f) => { if (!used[f.k] && f.syn.some((s) => s.length >= 5 && n.indexOf(s) > -1)) { used[f.k] = 1; out[i] = f.k; return true; } return false; }); });
  return out;
}
const hueOf = (name) => { let h = 0; for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * 7) % 360; return h; };
const nextId = () => DOGS.reduce((m, d) => Math.max(m, d.id), 100) + 1;

function rowToDog(map, row) {
  const g = {}; map.forEach((k, i) => { if (k && g[k] == null) g[k] = String(row[i] == null ? '' : row[i]).trim(); });
  const errors = [], warns = [];
  const name = g.name || ''; if (!name) errors.push('no name');
  const w = parseFloat(String(g.w || '').replace(/[^\d.]/g, '')); if (!(w > 0)) errors.push('weight missing or invalid');
  const age = parseAge(g.age); if (isNaN(age)) errors.push('age missing or invalid');
  if (errors.length) return { errors, warns, dog: null, name };
  let energy = parseEnergy(g.energy); if (!energy) { energy = 2; warns.push('energy not listed, set to medium'); }
  let deadline = '';
  if (g.deadline) {
    deadline = /^\d{1,2}$/.test(g.deadline) ? addDays(+g.deadline) : parseDate(g.deadline);
    if (!deadline) warns.push('could not read the euthanasia date'); else if (daysFrom(deadline) < 0) warns.push('euthanasia date has already passed');
  }
  const house = parseTri(g.house);
  const alt = parseTri(g.alt);
  const intake = parseDate(g.intake) || iso(TODAY);
  const hist = [{ id: uid(), date: intake, type: 'Intake', text: 'Arrived at the shelter.' }].concat(g.hist ? parseHistoryText(g.hist) : []);
  const hwRaw = g.hw || '';
  const dog = {
    id: 0, sid: MY_SHELTER, name, sex: /^f/i.test(g.sex || '') ? 'F' : /^m/i.test(g.sex || '') ? 'M' : '', w, age: Math.round(age * 10) / 10, mix: g.mix || 'Mixed breed', energy,
    apt: parseTri(g.apt), kids: parseTri(g.kids), cats: parseTri(g.cats), dogs: parseTri(g.dogs),
    house: house === true ? 'House-trained' : house === false ? 'Training in progress' : 'Not yet assessed', leash: 'Not yet assessed', h: hueOf(name),
    bio: g.bio || 'The shelter is still writing ' + name + "'s story.", routine: '', quirk: '', photo: '', status: 'available',
    intake, deadline, confirmed: nowStamp(), fee: false,
    med: { cond: splitList(g.cond), meds: splitList(g.meds), rabies: parseDate(g.rabies), dhpp: parseDate(g.dhpp), bord: parseDate(g.bord),
      hw: /neg/i.test(hwRaw) ? 'Negative' : /pos/i.test(hwRaw) ? 'Positive, treated' : hwRaw || 'Not tested', alt: alt === true ? 'Yes' : alt === false ? 'No' : 'Unknown', chip: parseTri(g.chip) === true, diet: '', monthly: null },
    hist, recs: []
  };
  const mo = parseFloat(String(g.monthly || '').replace(/[^\d.]/g, '')); if (mo > 0) dog.med.monthly = Math.round(mo);
  dog.fee = parseTri(g.fee) === true;
  const num = (v) => { const n = parseInt(String(v || '').replace(/[^\d]/g, ''), 10); return isNaN(n) ? '' : n; };
  dog.listing = { views: num(g.lviews), apps: num(g.lapps), declined: num(g.ldecl), note: g.lnote || '' };
  if (g.barriers) { dog.barriers = parseBarriers(g.barriers, warns); dog.reviewed = true; } else { dog.barriers = suggestBarriers(dog); dog.reviewed = false; }
  if (!g.bio) warns.push('no story yet');
  return { errors, warns, dog, name };
}
const TPL_HEAD = ['Name', 'Breed', 'Weight (lb)', 'Age', 'Sex', 'Intake Date', 'Euthanasia Date', 'Energy', 'Good with kids', 'Good with cats', 'Good with dogs', 'Apartment OK', 'House trained', 'Conditions', 'Medications', 'Rabies', 'DHPP', 'Bordetella', 'Heartworm', 'Spayed/Neutered', 'Microchipped', 'Monthly care cost', 'Fee sponsored', 'Behavior Notes', 'History', 'Barriers', 'Listing views', 'Applications', 'Declined', 'Listing note'];
/* one example row, clearly labeled, to show the format. Shelters delete it before importing. */
function templateCSV(withExample) {
  const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
  const ex = ['EXAMPLE Rex', 'Lab mix', '62', '11 years', 'M', '2026-10-01', '', 'Low', 'Yes', '', 'Yes', 'Yes', 'Yes', q('Arthritis; Dental disease'), q('Carprofen 50 mg once daily'), '2026-06-01', '2026-06-01', '', 'Negative', 'Yes', 'Yes', '45', 'No', q('Gentle and calm. Needs a quiet home.'),
    q('2026-10-01: Surrendered by owner|2026-10-04: Vet exam found arthritis. Started daily pain medication.'), q('Age|3|Eleven years old. Adopters scroll past seniors.|Feature him in a post that tells his story; Medical cost|1|About $45 a month|Offer a first-month medication fund'), '120', '2', '1', q('One applicant worried about vet bills.')];
  return TPL_HEAD.join(',') + (withExample ? '\n' + ex.join(',') : '');
}
const GUIDE = [
  ['Name', 'Required', 'Any text', 'Hazel'],
  ['Weight (lb)', 'Required', 'A number in pounds. Weight sets the life stage, because senior starts at a different age for each size.', '62'],
  ['Age', 'Required', 'Years, or a phrase. Estimates are fine.', '11, 11 years, 9 yrs 6 months, 8 months'],
  ['Breed', 'Optional', 'Breed or mix. Blank becomes "Mixed breed".', 'Lab mix'],
  ['Sex', 'Optional', 'F or M', 'F'],
  ['Intake Date', 'Recommended', 'When the dog arrived. Dates like 2026-10-01 or 10/1/2026. Blank means today. Days waiting is calculated from this.', '2026-10-01'],
  ['Euthanasia Date', 'Optional', 'Only for dogs on a euthanasia list. A date, or a number of days from today. Shows a countdown to adopters. Leave blank otherwise.', '2026-11-25 or 4'],
  ['Energy', 'Optional', 'Low, Medium or High. Blank becomes Medium.', 'Low'],
  ['Good with kids / cats / dogs, Apartment OK, House trained', 'Optional', 'Yes or No. Leave blank if not assessed. Blank is shown to adopters as unknown and is never treated as a no.', 'Yes'],
  ['Conditions, Medications', 'Optional', 'Several entries separated by semicolons. Used for the care level and for adopters\' budget fit.', 'Arthritis; Dental disease'],
  ['Rabies, DHPP, Bordetella', 'Optional', 'Date of the last vaccine.', '2026-06-01'],
  ['Heartworm', 'Optional', 'Negative, Positive, or free text. Blank becomes Not tested.', 'Negative'],
  ['Spayed/Neutered, Microchipped', 'Optional', 'Yes or No', 'Yes'],
  ['Monthly care cost', 'Optional', 'Your estimate in dollars of ongoing medical cost. Adopters see it next to their budget.', '45'],
  ['Fee sponsored', 'Optional', 'Yes if the adoption fee is waived or paid by a sponsor.', 'No'],
  ['Behavior Notes', 'Optional', 'The dog\'s story in plain language. Adopters read this first.', 'Gentle and calm.'],
  ['History', 'Optional', 'Dated lines separated by a vertical bar. Each starts with a date. Becomes the timeline.', '2026-10-01: Surrendered|2026-10-04: Vet exam'],
  ['Barriers', 'Recommended', 'Why this dog is still waiting. Separate reasons with semicolons. Inside each: Type | severity 1 to 3 | detail | next step. Types: ' + BARRIER_TYPES.join(', ') + '. This is the data the Insights learn from. Blank means Tailwise suggests reasons and marks them not reviewed.', 'Age|3|Eleven years old|Feature in a post'],
  ['Listing views, Applications, Declined, Listing note', 'Optional', 'What has happened with the listing so far. Whole numbers, and a short note on why applicants declined.', '120, 2, 1']
];
