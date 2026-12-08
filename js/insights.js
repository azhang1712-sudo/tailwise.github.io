'use strict';

/* ---------- Insights: why good dogs wait ---------- */
const MIN_N = 10;
function barrierStats(dogs) {
  const m = {};
  dogs.forEach((d) => { const seen = {}; (d.barriers || []).forEach((b) => { if (seen[b.type]) return; seen[b.type] = 1; const e = m[b.type] || (m[b.type] = { type: b.type, n: 0, sev: 0 }); e.n++; e.sev += b.sev; }); });
  return Object.keys(m).map((k) => m[k]).sort((a, b) => b.n - a.n || b.sev - a.sev);
}
const pct = (n, t) => (t ? Math.round(n / t * 100) : 0);
function median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2); }
/* ---------- shelter portal: open cases and area insights ---------- */
function casesHTML() {
  const mine = mineSorted().filter((d) => d.status !== 'hold'), rev = mine.filter((d) => d.reviewed).length;
  const sevTotal = (d) => (d.barriers || []).reduce((a, b) => a + b.sev, 0);
  const list = mine.slice().sort((a, b) => daysKey(a) - daysKey(b) || sevTotal(b) - sevTotal(a));
  const rows = list.map((d) => {
    const n = dLeft(d), L = d.listing || {}, hasL = L.views !== '' || L.apps !== '' || L.declined !== '';
    return '<div class="row' + (n !== null && n >= 0 ? ' urgent' : '') + '"><div class="row-head"><h3>' + esc(d.name) + '</h3><span class="chip' + (d.reviewed ? '' : ' warn') + '">' + (d.reviewed ? 'Reviewed' : 'Suggested, not reviewed') + '</span></div>' +
      '<div class="traits"><span class="stage">' + esc(stage(d).label) + '</span>' + (n !== null && n >= 0 ? '<span class="pill inline">Urgent · ' + leftText(n) + '</span>' : '') + '<span class="chip plain">' + daysIn(d) + ' days here</span></div>' +
      ((d.barriers || []).length ? '<div class="list">' + d.barriers.slice().sort((a, b) => b.sev - a.sev).map((b) => '<div class="brow"><div class="row-head"><b>' + esc(b.type) + '</b><span class="sev s' + b.sev + '"><b>' + SEV[b.sev] + '</b></span></div>' + (b.detail ? '<span>' + esc(b.detail) + '</span>' : '') + (b.fix ? '<span class="help"><b>Next step:</b> ' + esc(b.fix) + '</span>' : '') + '</div>').join('') + '</div>' : '<p class="help">No reasons recorded yet.</p>') +
      (hasL ? '<span class="help">Listing so far: ' + (L.views !== '' ? L.views + ' views' : 'views not entered') + ' · ' + (L.apps !== '' ? L.apps + ' application' + (L.apps === 1 ? '' : 's') : 'applications not entered') + (L.declined !== '' ? ' · ' + L.declined + ' declined' : '') + (L.note ? '. ' + esc(L.note) : '') + '</span>' : '') +
      '<div class="row-actions"><button class="btn small" data-act="edit" data-id="' + d.id + '">Review and edit</button></div></div>';
  }).join('');
  return '<div class="panel"><div><h3>Open cases</h3><p class="lede" style="margin-top:6px">For each dog still here: the specific reasons they are not being adopted, how much each matters, and the next step. Suggestions come from the file. Open a dog to confirm or correct them. This is the data the model learns from.</p></div>' +
    '<div class="prog"><span class="help">' + rev + ' of ' + mine.length + ' reviewed by staff</span><div class="qbar"><i style="width:' + pct(rev, mine.length) + '%"></i></div></div></div>' +
    (mine.length ? '<div class="cols">' + rows + '</div>' : emptyBox('No open cases.', 'Add a dog from Listings.'));
}
const progRow = (label, n, goal) => '<div class="prog"><div class="bl" style="display:flex;justify-content:space-between;gap:8px;font-size:.9rem"><span>' + esc(label) + '</span><span class="help">' + n + (goal ? ' of ' + goal : '') + '</span></div><div class="qbar"><i style="width:' + Math.min(100, goal ? pct(n, goal) : 0) + '%"></i></div></div>';
/* ---------- Insights: Austin Animal Center data ---------- */

const SRC = 'Austin Animal Center, October 2013 to November 2026';
const pc = (r) => { const v = r * 100; return (v < 10 && v !== 0 ? v.toFixed(1) : Math.round(v)) + '%'; };
const nice = (s) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace('Aco', 'ACO');
const BREED_NAME = { 'american pit bull terrier': 'American pit bull terrier', 'pit bull': 'Pit bull', 'chihuahua shorthair': 'Chihuahua', 'labrador retriever': 'Labrador retriever' };
const bname = (s) => BREED_NAME[s] || s.replace(/\b\w/g, (c) => c.toUpperCase());
function rateBars(list, label, max) {
  const m = max || Math.max.apply(null, list.map((x) => x[2]));
  return '<div class="bars">' + list.map((x) => '<div class="bar"><div class="bl"><span>' + esc(label(x[0])) + '</span><span>' + pc(x[2]) + ' · ' + x[1].toLocaleString('en-US') + ' dogs</span></div><div class="track" role="img" aria-label="' + esc(label(x[0])) + ': ' + pc(x[2]) + '"><i style="width:' + Math.round(x[2] / m * 100) + '%"></i></div></div>').join('') + '</div>';
}
const ageLabel = (s) => ({ 'under 6 months': 'Under 6 months', '6 months to 2': '6 months to 2 years', '2 to 5': '2 to 5 years', '5 to 8': '5 to 8 years', '8 to 11': '8 to 11 years', '11 and over': '11 years and over' }[s] || s);
const arriveLabel = (s) => ({ owner_surrender: 'Surrendered by an owner', stray: 'Found as a stray', public_assist: 'Public assist', abandoned: 'Abandoned', returned_adoption: 'Returned after adoption', agency: 'From another agency' }[s] || nice(s));
function austinHTML() {
  const A = AUSTIN, yr = A.year.filter((x) => x[0] !== '2026' || true);
  const head = '<div class="panel"><div><h2>Why good dogs wait</h2><p class="lede" style="margin-top:8px">What shelter records show about the dogs who wait longest. This comes from ' + A.stays.toLocaleString('en-US') + ' dog stays at ' + SRC + '. Tailwise adds local patterns below as shelters on the site list their dogs.</p></div>' +
    '<div class="stats"><div class="stat"><b>' + A.stays.toLocaleString('en-US') + '</b><span>Dog stays studied</span></div><div class="stat"><b>' + pc(A.overall) + '</b><span>Waited 30+ days</span></div><div class="stat"><b>' + pc(A.age[3][2]) + '</b><span>Ages 5 to 8 waited 30+</span></div><div class="stat"><b>' + pc(A.age[0][2]) + '</b><span>Under 6 months waited 30+</span></div></div></div>';
  const age = '<div class="panel"><div><h3>Waiting grows with age</h3><p class="help" style="margin-top:4px">Share of dogs that left alive after waiting 30 days or more, by age at intake.</p></div>' + rateBars(A.age, ageLabel, 0.4) +
    '<p class="help">Waits climb until about age 5 and stay near 31 percent through age 11. Dogs 11 and over show a lower share, and the records suggest part of that is because many older dogs leave through medical euthanasia instead of adoption, so they are not counted as waiting.</p></div>';
  const breed = '<div class="panel"><div><h3>Breed type changes the wait</h3><p class="help" style="margin-top:4px">Share waiting 30+ days, for breeds with at least 800 dogs.</p></div>' + rateBars(A.breed, bname, 0.55) +
    '<p class="help">Breed here is the shelter\'s label from how a dog looks, which is often a guess. Treat it as a stand-in for size and appearance, not a prediction about one dog.</p></div>';
  const arrive = '<div class="panel"><div><h3>How a dog arrived matters</h3><p class="help" style="margin-top:4px">Share waiting 30+ days, by how the dog came in.</p></div>' + rateBars(A.arrive.slice().sort((a, b) => b[2] - a[2]), arriveLabel, 0.5) + '</div>';
  const time = '<div class="panel"><div><h3>Waits have gotten longer</h3><p class="help" style="margin-top:4px">Share waiting 30+ days, by year of intake. 2013 and 2026 are partial years.</p></div>' + rateBars(yr, (s) => s, 0.5) +
    '<p class="help">The share was about 17 percent through 2017 and reached 33 to 39 percent in 2023 to 2025. The records show the change but not the reason. Crowding is one likely factor.</p></div>';
  const eu = '<div class="panel"><div><h3>Euthanasia for space or behavior is rare, and not highest for the oldest dogs</h3><p class="help" style="margin-top:4px">Share of dogs euthanized for reasons other than medical suffering, a court order or rabies risk. About 0.6 percent of recent stays.</p></div>' +
    rateBars(A.euAge, ageLabel, 0.03) + '<p class="help">It is highest for dogs 2 to 8 years old. Older dogs wait longer, but the oldest are mostly lost to medical euthanasia. By how a dog arrived:</p>' + rateBars(A.euArrive.slice().sort((a, b) => b[2] - a[2]), arriveLabel, 0.08) + '</div>';
  const model = '<div class="panel"><div><h3>How much can intake details tell us?</h3><p class="help" style="margin-top:4px">We trained models on this data to see whether a dog\'s wait can be predicted when the dog arrives. Tested on dogs the model had never seen, from mid-2024 on.</p></div>' +
    '<dl class="kv" style="grid-template-columns:1fr"><dt>Age alone</dt><dd>0.59 (a coin flip is 0.50)</dd><dt>Age, breed, sex, how it arrived</dt><dd>0.66</dd><dt>Adding intake condition (older records only)</dd><dd>0.74</dd><dt>Dogs most likely to wait</dt><dd>60% waited 30+ days, against 11% of the least likely tenth</dd></dl>' +
    '<p class="help">Intake details give a real but limited signal. Most of what decides a wait happens after arrival: the photo, the story, the price, and who sees the dog. That is why Tailwise records the specific reasons each dog is waiting. A neural network did no better than simpler models on this data, so these patterns come from the simpler ones. A model for euthanasia ranks dogs well overall but is not precise enough to ever decide about one dog.</p></div>';
  const limits = '<details class="how panel"><summary>Where this data comes from and what it cannot say</summary><p>' + SRC + '. One city and one open-admission shelter, so patterns may differ elsewhere. The records do not include weight, so breed stands in for size. Dogs still in the shelter are not counted yet. Waits over 120 days are slightly undercounted near the ends of the data. The newer export lacks intake condition for most dogs, which is why the last row in the model table uses older records only. Percentages describe groups of dogs, not any one dog.</p></details>';
  return head + age + breed + arrive + time + eu + model + limits;
}
function localWhyHTML() {
  const p = state.profile, area = baseListAll(), all = activeDogs(), st = barrierStats(area), ta = barrierStats(all), tot = area.length;
  const share = (type, arr, n) => { const e = arr.filter((x) => x.type === type)[0]; return e ? pct(e.n, n) : 0; };
  const diff = all.length !== area.length;
  const hd = '<div class="panel"><div><h3>Near you on Tailwise</h3><p class="help" style="margin-top:4px">Reasons recorded by shelters within ' + p.radius + ' miles of ZIP ' + esc(p.zip) + '. These fill in as shelters register and list dogs.</p></div>';
  if (!tot) return hd + '<p class="note">No Tailwise shelter within ' + p.radius + ' miles has listed dogs yet' + (p.radius < 50 ? '. <button class="linkbtn" data-act="widen">Search 50 miles</button>' : '') + '. Shelters can register in the Shelters tab and import their dogs from a spreadsheet.</p></div>';
  const stats = '<div class="stats"><div class="stat"><b>' + tot + '</b><span>Dogs in range</span></div><div class="stat"><b>' + area.filter(isUrgent).length + '</b><span>On the euthanasia list</span></div><div class="stat"><b>' + area.filter(isSenior).length + '</b><span>Seniors</span></div><div class="stat"><b>' + median(area.map(daysIn)) + '</b><span>Median days waiting</span></div></div>' +
    (tot < MIN_N ? '<p class="note">Only ' + tot + ' dog' + (tot === 1 ? '' : 's') + ' so far. Local patterns count as reliable at ' + MIN_N + ' or more, so read these as early signs.</p>' : '');
  const bars = '<div class="bars">' + st.map((e) => { const a = pct(e.n, tot), g = share(e.type, ta, all.length);
    return '<div class="bar"><div class="bl"><span>' + esc(e.type) + '</span><span>' + e.n + ' of ' + tot + ' · ' + a + '%</span></div><div class="track" role="img" aria-label="' + esc(e.type) + ': ' + a + ' percent of dogs in range"><i style="width:' + a + '%"></i>' + (diff ? '<span class="tick" style="left:calc(' + g + '% - 1px)"></span>' : '') + '</div></div>'; }).join('') + '</div>' + (diff ? '<div class="legend"><span><i></i>Dogs in your range</span><span><i class="t"></i>All Tailwise shelters</span></div>' : '');
  const fixes = {}; area.forEach((d) => { const seen = {}; (d.barriers || []).forEach((b) => { if (b.fix && !seen[b.fix]) { seen[b.fix] = 1; fixes[b.fix] = (fixes[b.fix] || 0) + 1; } }); });
  const topFix = Object.keys(fixes).map((k) => [k, fixes[k]]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return hd + stats + bars + '</div>' + (topFix.length ? '<div class="panel"><h3>What would help most near you</h3><ol class="steps">' + topFix.map((x) => '<li><b>' + x[1] + ' dog' + (x[1] === 1 ? '' : 's') + ':</b> ' + esc(x[0]) + '</li>').join('') + '</ol></div>' : '');
}
function renderWhy() {
  const act = '<div class="panel"><h3>How you can help</h3><ol class="steps"><li><b>Foster.</b> A foster home can pull a dog off the list within hours and keeps their file open.</li><li><b>Share.</b> Many dogs are pulled by someone who only saw a post. Use Share profile on any dog.</li><li><b>Sponsor.</b> A paid fee or a first-month medication fund removes the barrier for dogs flagged for cost.</li></ol><div class="row-actions"><button class="btn" data-act="go-browse">Browse dogs</button></div></div>';
  $('why').innerHTML = austinHTML() + (state.profile.known.zip ? localWhyHTML() : '') + act;
}

/* ---------- shelter portal: area insights ---------- */
function areaHTML() {
  const mine = activeDogs().filter((d) => d.sid === MY_SHELTER), others = baseListAll().filter((d) => d.sid !== MY_SHELTER);
  const bandOf = (a) => (a < 0.5 ? 0 : a < 2 ? 1 : a < 5 ? 2 : a < 8 ? 3 : a < 11 ? 4 : 5);
  const rows = AUSTIN.age.map((x, i) => { const g = mine.filter((d) => bandOf(d.age) === i), w = g.filter((d) => daysIn(d) >= 30).length;
    return '<div class="bar"><div class="bl"><span>' + ageLabel(x[0]) + '</span><span>Austin ' + pc(x[2]) + (g.length ? ' · You ' + pct(w, g.length) + '% (' + w + ' of ' + g.length + ')' : ' · no dogs here') + '</span></div><div class="track" role="img" aria-label="' + ageLabel(x[0]) + ': Austin ' + pc(x[2]) + '"><i style="width:' + Math.round(x[2] / 0.4 * 100) + '%"></i>' + (g.length ? '<span class="tick" style="left:calc(' + Math.min(100, pct(w, g.length) / 40 * 100) + '% - 1px)"></span>' : '') + '</div></div>'; }).join('');
  const bench = '<div class="panel"><div><h3>Your dogs against the Austin benchmark</h3><p class="help" style="margin-top:4px">Bars show the share of dogs at Austin Animal Center that waited 30+ days, by age. The marker shows the share of your current dogs who have already been here 30+ days. These are not the same measure, because your dogs are still waiting, so read the marker as a floor.</p></div>' +
    (mine.length ? '<div class="bars">' + rows + '</div><div class="legend"><span><i></i>Austin, finished stays</span><span><i class="t"></i>Your dogs, so far</span></div>' : '<p class="note">Add dogs to compare them with the benchmark.</p>') + '</div>';
  const sm = barrierStats(mine), so = barrierStats(others), types = sm.map((e) => e.type).concat(so.map((e) => e.type).filter((t) => !sm.some((e) => e.type === t)));
  const sh = (arr, t, n) => { const e = arr.filter((x) => x.type === t)[0]; return e ? pct(e.n, n) : 0; };
  const cmp = '<div class="panel"><div><h3>Your shelter and others near you</h3><p class="help" style="margin-top:4px">Share of dogs with each recorded reason: your ' + mine.length + ' dogs against ' + others.length + ' dogs at other Tailwise shelters in range. A reason common everywhere is an area pattern. A reason only you have is a local fix.</p></div>' +
    (!mine.length ? '<p class="note">Add dogs and record their reasons to see this.</p>' : !others.length ? '<p class="note">No other Tailwise shelters in range have listed dogs yet.</p>' : '') +
    (mine.length && (mine.length < MIN_N || others.length < MIN_N) ? '<p class="note">Small sample (' + mine.length + ' and ' + others.length + ' dogs). Treat these as early signs until each side has at least ' + MIN_N + '.</p>' : '') +
    (mine.length ? '<div class="bars">' + types.map((t) => { const a = sh(sm, t, mine.length), b = sh(so, t, others.length), nm = (sm.filter((x) => x.type === t)[0] || { n: 0 }).n;
      return '<div class="bar"><div class="bl"><span>' + esc(t) + '</span><span>You ' + a + '% (' + nm + ')' + (others.length ? ' · Others ' + b + '%' : '') + '</span></div><div class="track" role="img" aria-label="' + esc(t) + ': ' + a + ' percent of your dogs"><i style="width:' + a + '%"></i>' + (others.length ? '<span class="tick" style="left:calc(' + b + '% - 1px)"></span>' : '') + '</div></div>'; }).join('') + '</div>' : '') + '</div>';
  const mq = state.inquiries.filter((q) => { const d = dogById(q.dogId); return d && d.sid === MY_SHELTER && q.snap; }), nq = mq.length;
  const cnt = (f) => mq.filter((q) => f(q.snap.profile || {})).length;
  const dem = [['Apartment or condo', cnt((a) => a.home === 'apt')], ['House', cnt((a) => a.home === 'house')], ['Child at home', cnt((a) => a.kids === true)], ['Other pets at home', cnt((a) => a.pets)], ['Dog alone 8+ hours', cnt((a) => a.alone != null && a.alone >= 8)], ['Wants a low-energy dog', cnt((a) => a.energy === 1)], ['Wants a dog without ongoing care', cnt((a) => a.care === 0)]];
  const demand = '<div class="panel"><div><h3>Who is asking</h3><p class="help" style="margin-top:4px">From interest sent to your dogs on this device. Compare it with the reasons above to see where demand and your dogs do not line up.</p></div>' +
    (nq && nq < MIN_N ? '<p class="note">' + nq + ' case' + (nq === 1 ? '' : 's') + ' so far. A pattern counts as relevant at ' + MIN_N + ' or more.</p>' : '') +
    (nq ? '<div class="bars">' + dem.map((x) => '<div class="bar"><div class="bl"><span>' + x[0] + '</span><span>' + x[1] + ' of ' + nq + '</span></div><div class="track"><i style="width:' + pct(x[1], nq) + '%"></i></div></div>').join('') + '</div>' : '<p class="help">No interest yet.</p>') + '</div>';
  const adopted = state.outcomes.filter((o) => o.sid === MY_SHELTER && o.kind === 'adopted'), known = adopted.filter((o) => o.status !== 'unknown'), ret = adopted.filter((o) => o.status === 'returned'), cons = adopted.filter((o) => o.adopter && o.adopter.consent);
  const rev = mine.filter((d) => d.reviewed).length;
  const ready = '<div class="panel"><div><h3>Model readiness</h3><p class="help" style="margin-top:4px">A first match-and-return model needs about 500 adoptions with a known result, at least 50 returns, and adopters who agreed to share their answers. Until then Tailwise uses the transparent matching rules. The Austin data above shows wait patterns only. It has no adopter details, so it cannot teach a return model.</p></div>' +
    progRow('Dogs with staff-reviewed reasons', rev, mine.length) + progRow('Adoptions recorded', adopted.length, 500) + progRow('With a known result', known.length, 500) + progRow('Returns recorded', ret.length, 50) + progRow('Adopters who agreed to share answers', cons.length, adopted.length || 0) + '</div>';
  return bench + cmp + demand + ready;
}
