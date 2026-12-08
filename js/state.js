'use strict';

/* ---------- shelters (registered on this device until a server exists) and ZIP distance ---------- */
let MY_SHELTER = 0;
let SHELTERS = [];
const SHELTER_KINDS = ['Municipal shelter', 'County shelter', 'Nonprofit rescue', 'Foster network', 'Humane society', 'SPCA', 'Other'];
const HIST_TYPES = ['Intake', 'Vet', 'Surgery', 'Behavior', 'Foster', 'Urgent', 'Note'];
const BARRIER_TYPES = ['Age', 'Medical condition', 'Medical cost', 'Behavior with dogs', 'Behavior with cats', 'Behavior with kids', 'Separation anxiety', 'Leash or reactivity', 'Breed or size restrictions', 'Long shelter stay', 'No photo or thin story', 'Needs a yard or space', 'Mobility or stairs', 'Adoption fee', 'Other'];
const bslug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const REC_TYPES = ['Vaccination', 'Exam', 'Lab results', 'Imaging', 'Surgery / dental', 'Behavior evaluation', 'Intake / history', 'Other'];

/* ZIP centroids (US, ~42,000 ZIP codes) packed as 9 base-36 characters each: ZIP gap, latitude, longitude */
let ZIPS = null;
function zipPoint(z) {
  if (!ZIPS) {
    ZIPS = {}; let zc = 0;
    for (let i = 0; i + 9 <= ZIPDATA.length; i += 9) {
      zc += parseInt(ZIPDATA.substr(i, 3), 36);
      ZIPS[String(zc).padStart(5, '0')] = [(parseInt(ZIPDATA.substr(i + 3, 3), 36) - 2000) / 100, (parseInt(ZIPDATA.substr(i + 6, 3), 36) - 18000) / 100];
    }
  }
  return ZIPS[String(z == null ? '' : z)] || null;
}
function milesBetween(a, b) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}


/* ---------- app state ---------- */
let DOGS = [];
const DEFAULTS = { zip: '', radius: 25, home: 'apt', yard: null, energy: 2, care: 1, kids: false, cats: false, dogs: false, family: [], pets: [], sleep: '', meals: [], work: '', size: 'any', stairs: null, budget: null, experience: '', mode: 'either', alone: null, day: '', consent: false, done: false };
const blankProfile = () => Object.assign({}, DEFAULTS, { family: [], pets: [], meals: [], known: {}, notes: [] });
const state = {
  profile: blankProfile(),
  queue: [], idx: 0, undo: [], saved: [], inquiries: [], outcomes: [], seen: {},
  filter: 'all', shelterFilter: null, swipeSet: null, view: 'welcome',
  browse: { tab: 'senior', shelter: null, sMode: 'senior', sWin: 'any', sAge: '0', sSort: 'urgent', fSort: 'fit', unk: false },
  fil: { energy: [], apt: false, kids: false, cats: false, dogs: false, care: 'any', sizes: [], stages: [], urg: 'any' }, ready: false,
  auth: false, gate: 'signin', wipe: false, sTab: 'listings', editing: null, confirming: null, imp: null
};
let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    store.set('app', { v: 3, legacy: state.legacy || null, shelters: SHELTERS, dogs: DOGS, saved: state.saved, inquiries: state.inquiries, outcomes: state.outcomes, seen: state.seen, profile: state.profile });
  }, 150);
  if (typeof cloudSoon === 'function' && cloud.on) cloudSoon();
}
