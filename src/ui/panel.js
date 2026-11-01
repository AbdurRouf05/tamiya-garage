// =====================================================================
// PANEL
// =====================================================================
import { CATALOG, SLOT_KEYS, opt } from '../data/catalog.js';
import { check, optionProblem, stats } from '../data/rules.js';
import { PRESETS } from '../data/presets.js';
import { btnMotor } from './dom.js';
import { state, save } from '../state.js';
import { parts, buildCar, ORDER } from '../car/build.js';
import { blip, toggleMotor } from '../audio/sound.js';
import { updateNotes } from './callouts.js';

const slotsEl = document.getElementById('slots'), statusEl = document.getElementById('status'), statsEl = document.getElementById('stats');

export function renderPanel() {
  const issues = check(state.config);
  slotsEl.innerHTML = '';
  for (const k of SLOT_KEYS) {
    const mine = issues.filter(r => r.slots.includes(k));
    const level = mine.some(r => r.level === 'error') ? 'bad' : mine.length ? 'warn' : '';
    const div = document.createElement('div');
    div.className = 'slot';
    const st = level === 'bad' ? '<span class="st" style="color:var(--bad)">✗ TIDAK COCOK</span>'
             : level === 'warn' ? '<span class="st" style="color:var(--warn)">! PERHATIAN</span>' : '<span class="st" style="color:var(--ok)">✓</span>';
    div.innerHTML = `<label>${CATALOG[k].label}${st}</label>`;
    const sel = document.createElement('select');
    sel.className = level;
    for (const o of CATALOG[k].options) {
      const prob = optionProblem(k, o.id, state.config);
      const op = document.createElement('option');
      op.value = o.id;
      op.textContent = (prob ? '✗ ' : '') + o.name;
      if (prob) { op.className = 'x'; op.title = prob; }
      op.selected = o.id === state.config[k];
      sel.appendChild(op);
    }
    sel.onchange = () => setPart(k, sel.value);
    div.appendChild(sel);
    div.insertAdjacentHTML('beforeend', `<div class="desc">${opt(k, state.config[k]).desc}</div>`);
    slotsEl.appendChild(div);
  }
  const errs = issues.filter(r => r.level === 'error'), warns = issues.filter(r => r.level === 'warn');
  statusEl.className = errs.length ? 'bad' : 'ok';
  statusEl.innerHTML = errs.length
    ? `<b>✗ BELUM BISA JALAN · ${errs.length} MASALAH</b><ul>${errs.map(r => `<li>${r.msg}</li>`).join('')}${warns.map(r => `<li class="w">${r.msg}</li>`).join('')}</ul>`
    : `<b>✓ RAKITAN COCOK · SIAP BALAP</b>${warns.length ? `<ul>${warns.map(r => `<li class="w">${r.msg}</li>`).join('')}</ul>` : ''}`;

  const s = stats(state.config);
  const row = (n, v, t = v) => `<div class="stat"><span>${n}</span><div class="bar"><i style="width:${v}%"></i></div><span>${t}</span></div>`;
  statsEl.innerHTML = row('Kecepatan', s.speed) + row('Akselerasi', s.accel) + row('Tikungan', s.corner) + row('Stabilitas', s.stable)
    + `<div class="stat"><span>Berat</span><span></span><span>≈${s.weight}g</span></div>`;

  const pr = PRESETS[state.presetIdx];
  const isPreset = pr && SLOT_KEYS.every(k => pr.cfg[k] === state.config[k]);
  document.getElementById('sideOwner').textContent = isPreset ? pr.owner : 'RAKITAN SENDIRI';
  document.getElementById('sideNum').textContent = isPreset ? `${pr.liv.num} / 04` : '—';
  document.getElementById('sideName').textContent = isPreset ? pr.name : (pr ? pr.name + ' (MODIF)' : 'MESIN KUSTOM');
  document.getElementById('sideTag').textContent = isPreset ? pr.tag : 'Rakitan hasil modifikasimu sendiri.';
  document.querySelectorAll('.card').forEach((el, i) => el.classList.toggle('on', i === state.presetIdx));
  btnMotor.disabled = errs.length > 0;
  if (errs.length && state.motorOn) toggleMotor();
  updateNotes();
}

function setPart(k, id) {
  state.config[k] = id;
  save();
  buildCar(state.config, state.livery, [k]);
  renderPanel();
  blip(520, 0.06);
}
function loadPreset(i) {
  state.presetIdx = i;
  state.config = { ...PRESETS[i].cfg };
  state.livery = { ...PRESETS[i].liv };
  save();
  buildCar(state.config, state.livery, SLOT_KEYS);
  parts.forEach(p => p.local = 1 + ORDER.indexOf(p.slot) * 0.35);
  renderPanel();
}

// Kartu preset dengan gambar mini mobil
const presetsEl = document.getElementById('presets');
PRESETS.forEach((pr, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  const cv = document.createElement('canvas');
  cv.width = 150; cv.height = 52;
  const g = cv.getContext('2d'), hex = c => '#' + c.toString(16).padStart(6, '0');
  const body = opt('body', pr.cfg.body);
  g.save(); g.translate(75, 50); g.scale(7.5, -7.5);
  g.fillStyle = hex(pr.liv.p);
  g.beginPath(); body.profile.forEach(([x, y], k) => k ? g.lineTo(x, y - 1.8) : g.moveTo(x, y - 1.8)); g.closePath(); g.fill();
  g.fillStyle = hex(pr.liv.s); g.fillRect(-7, 0.9, 11, 0.35);
  g.fillStyle = '#0b1018'; g.beginPath(); g.ellipse(body.canopy[0], body.canopy[1] - 1.8, 2, 0.7, 0, 0, Math.PI); g.fill();
  if (body.wing) { g.fillStyle = hex(pr.liv.s); g.fillRect(-8.4, 4.1, 2.4, 0.3); }
  for (const x of [5.4, -5.4]) { g.fillStyle = '#111'; g.beginPath(); g.arc(x, 0.3, 1.75, 0, Math.PI * 2); g.fill(); g.fillStyle = hex(pr.liv.rim); g.beginPath(); g.arc(x, 0.3, 1.0, 0, Math.PI * 2); g.fill(); }
  g.restore();
  el.innerHTML = `<div class="n">${pr.liv.num}</div>`;
  el.appendChild(cv);
  el.insertAdjacentHTML('beforeend', `<h4 class="display">${pr.name}</h4><p>${pr.style}</p>`);
  el.onclick = () => loadPreset(i);
  presetsEl.appendChild(el);
});
