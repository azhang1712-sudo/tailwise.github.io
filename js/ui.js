'use strict';

/* ---------- sheet and toast ---------- */
let lastFocus = null;
function openSheet(html, mount) {
  if ($('sheet').hidden) lastFocus = document.activeElement;
  $('sheet-body').innerHTML = html;
  $('sheet').hidden = false; $('sheet-box').scrollTop = 0; $('sheet-box').focus();
  document.body.style.overflow = 'hidden';
  if (mount) mount($('sheet-body'));
}
function closeSheet() {
  if ($('sheet').hidden) return;
  $('sheet').hidden = true; $('sheet-body').innerHTML = ''; document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (_) {} }
}
let toastTimer = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

const PAW = '<svg class="paw" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="6" cy="10" rx="2.4" ry="3"/><ellipse cx="10.5" cy="5.5" rx="2.4" ry="3"/><ellipse cx="17" cy="6.5" rx="2.4" ry="3"/><ellipse cx="20" cy="12" rx="2.2" ry="2.8"/><path d="M12.5 11c3 0 6 3.2 6 6.2 0 2-1.6 3-3.4 3-1.2 0-1.9-.5-2.6-.5s-1.4.5-2.6.5C6.1 20.2 4.5 19.2 4.5 17.2c0-3 3-6.2 6-6.2z"/></svg>';

function photoHTML(d, inner) {
  return '<div class="photo' + (d.photo ? ' has-img' : '') + '" style="--h:' + d.h + (d.photo ? ";background-image:url('" + d.photo + "')" : '') + '">' +
    (d.photo ? '' : PAW + '<span class="ph-note">Photo placeholder</span>') + (inner || '') + '</div>';
}
function urgentBox(d) {
  const n = dLeft(d); if (n === null || n < 0) return '';
  const stale = daysSince(d.confirmed) >= 2;
  return '<div class="urgent-box"><b>This dog is on the shelter\'s euthanasia list.</b><span>' + leftText(n) + ' (' + fmtDate(d.deadline) + ') unless adopted, fostered, or pulled by a rescue. You can adopt, foster, or share this dog.</span>' +
    '<span class="help">Listing confirmed ' + agoText(d.confirmed) + (stale ? '. Ask the shelter to reconfirm before you travel.' : '.') + '</span></div>';
}
function traitsOf(d) {
  const t = [energyLabel(d.energy), d.house, d.leash];
  if (d.kids === true) t.push('Good with kids'); if (d.cats === true) t.push('Cat-friendly'); if (d.dogs === true) t.push('Dog-friendly'); if (d.apt === true) t.push('Apartment OK');
  return t;
}
