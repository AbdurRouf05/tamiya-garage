// =====================================================================
// CATATAN PART (callout di samping, tidak menutupi mobil)
// =====================================================================
import * as THREE from 'three';
import { SLOT_KEYS, opt } from '../data/catalog.js';
import { btnNotes } from './dom.js';
import { state } from '../state.js';
import { camera } from '../core/scene.js';
import { car, parts } from '../car/build.js';

const tmp = new THREE.Vector3(), box = new THREE.Box3();

const SLOT_NAME = { chassis:'Sasis', motor:'Dinamo', gear:'Gear', battery:'Baterai', extra:'Aksesori', wheel:'Roda ×4', roller:'Roller ×4', plate:'Bumper / Plate', body:'Body' };
const svgEl = document.getElementById('callouts');
const notes = {};
for (const k of SLOT_KEYS) { const d = document.createElement('div'); d.className = 'note'; document.body.appendChild(d); notes[k] = d; }
let notesOn = true;
btnNotes.onclick = () => { notesOn = !notesOn; btnNotes.classList.toggle('on', notesOn); btnNotes.textContent = `Catatan Part: ${notesOn ? 'Tampil' : 'Sembunyi'}`; };
export function updateNotes() { for (const k of SLOT_KEYS) notes[k].innerHTML = `${SLOT_NAME[k]}<small>${opt(k, state.config[k]).name}</small>`; }
const cornerV = new THREE.Vector3(), anchorV = new THREE.Vector3();
function toScreen(v) { v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
export function updateCallouts(e) {
  const show = notesOn && e > 0.6 && state.mode !== 'lintasan';
  for (const k of SLOT_KEYS) notes[k].style.opacity = show ? 1 : 0;
  if (!show) { if (svgEl.childElementCount) svgEl.innerHTML = ''; return; }
  box.setFromObject(car);
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < 8; i++) {
    cornerV.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    const [sx] = toScreen(cornerV);
    minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
  }
  // Titik tunjuk tiap slot: part slot itu yang paling dekat ke kamera
  const items = [];
  for (const k of SLOT_KEYS) {
    let bd = Infinity;
    for (const p of parts) {
      if (p.slot !== k) continue;
      box.setFromObject(p.g).getCenter(tmp);
      const d = tmp.distanceTo(camera.position);
      if (d < bd) { bd = d; anchorV.copy(tmp); }
    }
    if (bd === Infinity) { notes[k].style.opacity = 0; continue; } // slot tanpa part (mis. Aksesori: tanpa)
    const [x, y] = toScreen(anchorV);
    items.push({ k, x, y });
  }
  const wide = innerWidth > 800;
  const leftLim = wide ? 360 : 8, rightLim = wide ? innerWidth - 330 : innerWidth - 8;
  const mid = (minX + maxX) / 2;
  let html = '';
  for (const side of [-1, 1]) {
    const list = items.filter(i => side < 0 ? i.x < mid : i.x >= mid).sort((a, b) => a.y - b.y);
    const col = side < 0 ? Math.max(leftLim + 160, Math.min(mid - 40, minX - 30)) : Math.min(rightLim - 160, Math.max(mid + 40, maxX + 30));
    const ys = list.map(i => i.y);
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 42);
    const over = (ys.length ? ys[ys.length - 1] : 0) - (innerHeight - (wide ? 200 : 30));
    if (over > 0) for (let i = 0; i < ys.length; i++) ys[i] -= over;
    for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], 120 + i * 42);
    list.forEach((it, i) => {
      const n = notes[it.k], y = ys[i];
      n.style.top = `${y}px`;
      if (side < 0) { n.style.left = ''; n.style.right = `${innerWidth - col}px`; }
      else { n.style.right = ''; n.style.left = `${col}px`; }
      const ex = col - side * 16;
      html += `<polyline points="${col},${y} ${ex},${y} ${it.x},${it.y}" fill="none" stroke="#f0c020" stroke-width="1.6" stroke-opacity=".95"/>`
            + `<circle cx="${it.x}" cy="${it.y}" r="4" fill="#ffe27a" stroke="#1a1a1a" stroke-width="1.2"/>`;
    });
  }
  svgEl.innerHTML = html;
}
