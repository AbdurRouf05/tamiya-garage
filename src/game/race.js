// =====================================================================
// LINTASAN: balap otomatis (mini 4WD tidak bisa disetir, dipandu roller)
// Fisika per langkah tetap 1/240 s: dorongan dinamo (dibagi bobot), gravitasi di tanjakan,
// lompat bila permukaan "jatuh" lebih cepat dari lintasan balistik, gaya samping di tikungan
// miring dan jembatan pindah jalur. Keluar lintasan (course-out) bila gaya samping melebihi
// cengkeraman roller/plate, atau mobil melayang di atas dinding sambil oleng.
// =====================================================================
import * as THREE from 'three';
import { stats } from '../data/rules.js';
import { btnRace, btnCam } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { state, invalid } from '../state.js';
import { camera, controls, key } from '../core/scene.js';
import { TR, TRACK_LEN, U_LINE, SECTIONS, laneInfo, trackAt } from '../world/track.js';
import { car } from '../car/build.js';
import { ensureAudio, blip } from '../audio/sound.js';
import { setFov } from './env.js';
import { driftEffects } from './fx.js';
import { CAMS } from './camera.js';

export const race = {
  on:false, s:U_LINE, lane:0, v:0, lap:0, lapT:0, best:null, crash:null, slip:0, side:0, yaw:0,
  air:null, acc:0, jumps:0, lapLane:0, heat:[], laps:[], outs:[], laneChanges:0, maxAir:0,
};
export function raceParams() {
  const st = stats(state.config);
  return {
    vMax:20 + st.speed * 0.6, acc:12 + st.accel * 0.45, limit:40 + st.corner * 1.6 + st.stable * 0.8,
    wf:st.weight / 125, stable:st.stable, corner:st.corner, weight:st.weight,
  };
}
const H = 1 / 240;                 // langkah fisika
const SLOPE_K = 0.55;              // porsi gravitasi yang terasa di tanjakan (roda + gear menahan)
const CLEAR = 0.6;                 // celah roller ke dinding (satuan)
const K_KICK = 0.12;               // gangguan samping saat lepas landas
const mod = x => ((x % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
// true bila titik x dilewati saat maju dari a ke b
const passed = (a, b, x) => { const d = mod(b - a), e = mod(x - a); return d > 0 && e > 0 && e <= d; };

export function resetRace(full = true) {
  Object.assign(race, { on:false, crash:null, v:0, s:U_LINE, lapT:0, slip:0, side:0, air:null, acc:0, lapLane:race.lane });
  if (full) Object.assign(race, { lap:0, lane:0, lapLane:0, heat:[], laps:[], outs:[], laneChanges:0, jumps:0, maxAir:0 });
  btnRace.textContent = 'Mulai Balap';
}
export function topView() {
  controls.target.set(0, 0, 0);
  camera.position.set(0, 330, 250);
  setFov(36);
}
btnRace.onclick = () => {
  if (invalid()) { toast('Rakitan belum valid. Perbaiki part yang tidak cocok di Garasi dulu.'); return; }
  ensureAudio();
  if (race.crash) return;
  race.on = !race.on;
  btnRace.textContent = race.on ? 'Berhenti' : 'Mulai Balap';
  // Start selalu dari garis start (lap penuh); bila masih meluncur, lanjutkan saja
  if (race.on && race.v < 0.5) { resetRace(false); race.on = true; btnRace.textContent = 'Berhenti'; race.heat = []; }
};
btnCam.onclick = () => {
  state.camMode = (state.camMode + 1) % CAMS.length;
  btnCam.textContent = `Kamera: ${CAMS[state.camMode]}`;
  const free = CAMS[state.camMode] === 'Atas';
  controls.enabled = free;
  if (free) topView();
};

function lapDone() {
  race.lap++;
  const t = race.lapT, rec = race.best === null || t < race.best;
  if (rec) race.best = t;
  race.laps.push({ lap:race.lap, t, lane:race.lapLane });
  race.heat.push(t);
  let msg = `LAP ${race.lap} · ${t.toFixed(2)} detik · jalur ${race.lapLane + 1}→${race.lane + 1}${rec ? ' · REKOR BARU!' : ''}`;
  if (race.heat.length === 3) { msg += ` · TOTAL 3 JALUR ${race.heat.reduce((a, b) => a + b, 0).toFixed(2)} dtk`; race.heat = []; }
  toast(msg);
  blip(rec ? 880 : 660, 0.15);
  race.lapT = 0;
  race.lapLane = race.lane;
}
const OUT_MSG = {
  corner:'KELUAR LINTASAN di tikungan! Terlalu kencang untuk roller dan plate ini. Turunkan kecepatan, atau pasang roller dan plate yang lebih mantap.',
  lc:'KELUAR LINTASAN di jembatan pindah jalur! Belokan jembatan terlalu tajam untuk kecepatan ini. Pakai roller/plate yang lebih mantap.',
  jump:'KELUAR LINTASAN! Mobil terbang melewati dinding saat melompat. Kurang stabil: pakai roda low-profile, plate karbon, sasis lebih berat, atau kurangi kecepatan.',
};
function courseOut(kind, side) {
  const L = laneInfo(race.lane, race.s);
  const fwd = new THREE.Vector3(Math.cos(race.yaw), 0, -Math.sin(race.yaw));
  const right = new THREE.Vector3(Math.sin(L.h), 0, Math.cos(L.h));
  const vy = race.air ? Math.max(race.air.vy, 10) : 22;
  race.crash = { t:0, vel:fwd.multiplyScalar(race.v * 0.75).addScaledVector(right, side * race.v * 0.45).setY(vy), spin:new THREE.Vector3(7, 3, 5) };
  race.outs.push({ kind, lap:race.lap + 1, lane:race.lane, s:+race.s.toFixed(1), v:+race.v.toFixed(1) });
  race.on = false; race.air = null; race.slip = race.side = 0;
  btnRace.textContent = 'Mulai Balap';
  toast(OUT_MSG[kind]);
  blip(160, 0.4);
}
// Maju sepanjang garis tengah; urus pindah jalur dan hitungan lap
function advance(du) {
  const prev = race.s;
  race.s = mod(race.s + du);
  if (passed(prev, race.s, SECTIONS.lcEnd)) { race.lane = (race.lane + 1) % 3; race.laneChanges++; }
  if (race.on && passed(prev, race.s, U_LINE)) lapDone();
}
const L1 = {}, L2 = {};
function step(h, P) {
  const L = laneInfo(race.lane, race.s, L1);
  const stretch = Math.hypot(1 + L.k * L.o, L.dodu);      // panjang horizontal jalur per satuan u
  const ds = Math.hypot(stretch, L.dydu);
  const sinA = L.dydu / ds;
  if (race.on) race.lapT += h;
  if (!race.air) {
    let a = race.on ? (race.v < P.vMax ? P.acc * (1 - 0.5 * race.v / P.vMax) / P.wf : -(race.v - P.vMax) * 1.5) : -40;
    a -= TR.g * SLOPE_K * sinA;
    race.v = Math.max(race.on ? 3 : 0, race.v + a * h);
    const du = race.v * h / ds;
    // Lompat: lintasan balistik berada di atas permukaan berikutnya
    const N = laneInfo(race.lane, race.s + du, L2);
    const vy = race.v * sinA;
    if (race.v > 6 && L.y + vy * h - 0.5 * TR.g * h * h > N.y + 1e-3) {
      const instab = Math.pow(1 - P.stable / 100, 1.5) * (125 / P.weight);
      const kick = race.v * K_KICK * instab * Math.min(1, 0.15 + 3 * Math.abs(vy) / (race.v + 1)) * (race.jumps++ % 2 ? 1 : -1);
      race.air = { y:L.y, vy, o:L.o, vo:race.v * L.dodu / stretch + kick, t:0, peak:0, bounces:0 };
    }
    // Gaya samping: lengkung jalur (tikungan) + belokan S jembatan; tikungan miring menambah batas
    const curv = L.k / (1 + L.k * L.o) + L.d2o / (stretch * stretch);
    const aLat = race.v * race.v * curv;
    const help = Math.sign(aLat) === Math.sign(L.bank) ? 1 + 1.2 * Math.tan(Math.abs(L.bank)) : 1;
    const ratio = Math.abs(aLat) / (P.limit * help);
    race.ratio = ratio;
    race.slip += (THREE.MathUtils.clamp((ratio - 0.55) / 0.45, 0, 1) - race.slip) * Math.min(1, h * 5);
    race.side += (race.slip * 0.4 * Math.sign(aLat || 1) - race.side) * Math.min(1, h * 4);
    if (ratio > 1 && !race.air) { courseOut(L.lc ? 'lc' : 'corner', Math.sign(aLat)); return true; }
    advance(du);
    return false;
  }
  // ---- Melayang: tanpa dorongan, terbang lurus (relatif jalur, tikungan mendorong ke luar)
  const A = race.air;
  A.t += h;
  race.v = Math.max(0, race.v - 2 * h);
  A.vo += L.k * race.v * race.v * h;
  A.o += A.vo * h;
  A.vy -= TR.g * h;
  A.y += A.vy * h;
  advance(race.v * h / (1 + L.k * A.o));
  const M = laneInfo(race.lane, race.s, L2);
  const dev = A.o - M.o, airH = A.y - M.y;
  A.peak = Math.max(A.peak, airH);
  race.maxAir = Math.max(race.maxAir, airH);
  const catchH = TR.wallH * (0.55 + 0.4 * P.corner / 100);
  if (Math.abs(dev) > CLEAR) {
    if (airH > catchH) { courseOut('jump', Math.sign(dev)); return true; }
    // Masih di bawah bibir dinding: roller menahan, mobil tergesek kembali ke jalurnya
    A.o = M.o + Math.sign(dev) * CLEAR;
    A.vo = race.v * M.dodu;
    race.v *= 0.995;
  }
  if (A.y <= M.y) {
    const vys = race.v * M.dydu, imp = vys - A.vy;
    race.v *= 1 - Math.min(0.2, Math.max(0, imp) * 0.003);
    const rest = THREE.MathUtils.clamp(0.3 * (125 / P.weight) * (1.2 - P.stable / 200), 0.05, 0.45);
    if (imp > 14 && A.bounces < 3) { A.y = M.y; A.vy = vys + imp * rest; A.bounces++; }
    else { race.air = null; race.slip = Math.max(race.slip, Math.min(0.6, imp / 80)); }
  }
  return false;
}
const qB = new THREE.Quaternion(), qL = new THREE.Quaternion(), mB = new THREE.Matrix4(), eL = new THREE.Euler();
const vF = new THREE.Vector3(), vU = new THREE.Vector3(), vR = new THREE.Vector3();
export function placeCar() {
  const L = laneInfo(race.lane, race.s);
  const A = race.air;
  const stretch = Math.hypot(1 + L.k * L.o, L.dodu);
  const o = A ? A.o : L.o + race.side;
  const y = A ? A.y : L.y;
  const fixedYaw = A ? L.h - Math.atan2(A.vo, Math.max(race.v, 1)) : L.h - Math.atan2(L.dodu, stretch);
  const pitch = A ? Math.atan2(A.vy, Math.max(race.v, 1)) * 0.7 : Math.atan2(L.dydu, stretch);
  race.yaw = fixedYaw;
  car.position.set(L.x + Math.sin(L.h) * o, y, L.z + Math.cos(L.h) * o);
  // Basis: maju (dengan pitch), kanan (dimiringkan tikungan), atas = kanan × maju
  vF.set(Math.cos(fixedYaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(fixedYaw) * Math.cos(pitch));
  const b = A ? 0 : L.bank;
  vR.set(Math.sin(fixedYaw) * Math.cos(b), Math.sin(b), Math.cos(fixedYaw) * Math.cos(b));
  vU.crossVectors(vR, vF).normalize();
  vR.crossVectors(vF, vU).normalize();
  mB.makeBasis(vF, vU, vR);
  qB.setFromRotationMatrix(mB);
  // Drift: hidung masuk ke dalam tikungan; di udara mobil sedikit oleng
  eL.set(A ? A.vo * 0.03 : 0, race.slip * 0.32, A ? -A.vo * 0.015 : 0);
  qL.setFromEuler(eL);
  car.quaternion.copy(qB).multiply(qL);
  // Lampu utama (dan bayangannya) ikut mobil supaya bayangan ada di seluruh lintasan
  key.position.set(car.position.x + 14, car.position.y + 26, car.position.z + 12);
  key.target.position.copy(car.position);
  key.target.updateMatrixWorld();
}
export function updateRace(dt) {
  const P = raceParams();
  if (race.crash) {
    const c = race.crash;
    c.t += dt;
    c.vel.y -= 70 * dt;
    car.position.addScaledVector(c.vel, dt);
    if (car.position.y < 0.3) { car.position.y = 0.3; c.vel.multiplyScalar(0.55); c.vel.y = Math.abs(c.vel.y) * 0.35; c.spin.multiplyScalar(0.6); }
    car.rotation.x += c.spin.x * dt; car.rotation.y += c.spin.y * dt; car.rotation.z += c.spin.z * dt;
    if (c.t > 2.6) { resetRace(false); placeCar(); }
    return;
  }
  race.acc += dt;
  for (let n = 0; race.acc >= H && n < 40; n++) {
    race.acc -= H;
    if (step(H, P)) return;
  }
  placeCar();
  if (race.slip > 0.25 && !race.air) driftEffects(race.slip, car.position.y, race.yaw, true);
}
