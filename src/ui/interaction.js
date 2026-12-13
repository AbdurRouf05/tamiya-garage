// =====================================================================
// INTERAKSI: pilih part, exploded view, dan rakit manual per part
// =====================================================================
import * as THREE from 'three';
import { opt } from '../data/catalog.js';
import { check } from '../data/rules.js';
import { btnExplode, btnSpin } from './dom.js';
import { toast } from './toast.js';
import { state, save } from '../state.js';
import { renderer, camera, controls } from '../core/scene.js';
import { modelLiveryTex } from '../core/textures.js';
import { car, parts, bodyMats, ORDER } from '../car/build.js';
import { blip } from '../audio/sound.js';
import { pullCamera } from '../game/camera.js';
import { drive, stopDrive } from '../game/drive.js';

function select(p) {
  if (state.selected) state.selected.meshes.forEach(m => m.material.emissive?.setHex(m.userData.bad ? 0x660000 : 0));
  state.selected = p === state.selected ? null : p;
  const info = document.getElementById('info');
  if (!state.selected) { info.style.display = 'none'; return; }
  state.selected.meshes.forEach(m => m.material.emissive?.setHex(0x553300));
  const o = opt(state.selected.slot, state.config[state.selected.slot]);
  const prob = check(state.config).filter(r => r.slots.includes(state.selected.slot)).map(r => r.msg);
  document.getElementById('infoTitle').textContent = state.selected.name;
  document.getElementById('infoText').innerHTML = o.desc + (prob.length ? `<br><br><span style="color:#ff8a80">${prob.join('<br>')}</span>` : '');
  info.style.display = 'block';
}

// Urutan rakit yang masuk akal: part apa saja yang harus terpasang sebelum part ini
function requires(p) {
  const main = parts[0];
  if (p === main) return [];
  const by = pred => parts.filter(q => q !== p && pred(q));
  // Spoiler duduk di atas body, jadi dipasang paling akhir
  if (p.slot === 'body') return by(q => q.name !== 'Sliding Spoiler');
  if (p.name === 'Sliding Spoiler') return by(() => true);
  const req = [main];
  if (p.slot === 'wheel') req.push(...by(q => /^As |^Bearing/.test(q.name)));
  if (p.slot === 'roller') { const end = p.name.includes('Depan') ? 'Depan' : 'Belakang'; req.push(...by(q => q.slot === 'plate' && q.name.endsWith(end))); }
  if (p.name.startsWith('Mass Damper')) req.push(...by(q => q.slot === 'plate' && q.name.endsWith('Belakang')));
  if (p.slot === 'motor') req.push(...by(q => q.name === 'Dudukan Dinamo'));
  if (p.slot === 'gear') req.push(...by(q => q.slot === 'motor'));
  if (p.name === 'Gear Cover') req.push(...by(q => q.slot === 'gear' || q.slot === 'motor'));
  if (p.name === 'Penahan Baterai') req.push(...by(q => q.slot === 'battery'));
  if (p.name === 'Tombol Saklar') req.push(...by(q => q.name === 'Penutup Saklar'));
  return req;
}
const uniqNames = list => [...new Set(list.map(q => q.name.replace(/ (Depan|Belakang)? ?(Kiri|Kanan)$/, '')))].slice(0, 3).join(', ');
function toggleInstall(p) {
  if (p.exT === 1) {
    const miss = requires(p).filter(q => q.exT === 1);
    if (miss.length) { toast(`Belum bisa dipasang. Pasang dulu: ${uniqNames(miss)}`); blip(180, 0.18); return; }
    p.exT = 0;
    blip(720, 0.08);
    if (parts.every(q => q.exT === 0)) { toast('Rakitan lengkap! Semua part sudah terpasang.'); btnExplode.classList.remove('on'); blip(990, 0.25); }
  } else {
    const deps = parts.filter(q => q.exT === 0 && q !== p && requires(q).includes(p));
    if (deps.length) { toast(`Belum bisa dilepas. Lepas dulu: ${uniqNames(deps)}`); blip(180, 0.18); return; }
    p.exT = 1;
    blip(420, 0.08);
  }
}
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', e => {
  if (state.mode === 'lintasan' || drive.active || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(car.children, true).find(h => h.object.userData.part);
  if (!hit) return;
  const p = hit.object.userData.part;
  // Saat ada part yang terbongkar, klik = pasang / lepas part itu
  if (parts.some(q => q.exT === 1)) toggleInstall(p);
  select(p);
});
btnExplode.onclick = () => {
  const on = !parts.some(p => p.exT === 1);
  parts.forEach(p => p.exT = on ? 1 : 0);
  btnExplode.classList.toggle('on', on);
  pullCamera(on);
};
document.getElementById('btnManual').onclick = () => {
  if (state.mode === 'lintasan') return;
  stopDrive(true);
  parts.forEach(p => p.exT = 1);
  btnExplode.classList.add('on');
  pullCamera(true);
  toast('Rakit manual: klik part satu per satu untuk memasangnya. Urutannya harus masuk akal (contoh: baterai sebelum penahannya, body terakhir).');
};
btnSpin.onclick = () => { controls.autoRotate = !controls.autoRotate; btnSpin.classList.toggle('on', controls.autoRotate); };
document.getElementById('btnBuild').onclick = () => {
  parts.forEach(p => { p.exT = 0; p.ex = 0; p.local = 1 + ORDER.indexOf(p.slot) * 0.55; });
  btnExplode.classList.remove('on');
};
const BODY_COLORS = [0x1d4fd8, 0xd81e1e, 0x16171b, 0x13a35a, 0xffb300, 0x7b2fd0, 0xf2f2f2];
document.getElementById('btnColor').onclick = () => {
  const i = (BODY_COLORS.indexOf(state.livery.p) + 1) % BODY_COLORS.length;
  state.livery = { ...state.livery, p:BODY_COLORS[i] };
  save();
  for (const m of bodyMats) {
    if (m.userData.liveryModel) { m.map = modelLiveryTex(state.livery); m.needsUpdate = true; }
    else m.color.setHex(state.livery.p);
  }
};
