// =====================================================================
// LINTASAN: balap otomatis (mini 4WD tidak bisa disetir, dipandu roller)
// =====================================================================
import * as THREE from 'three';
import { stats } from '../data/rules.js';
import { btnRace, btnCam } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { state, invalid } from '../state.js';
import { camera, controls } from '../core/scene.js';
import { TR, TRACK_LEN, trackAt } from '../world/track.js';
import { car } from '../car/build.js';
import { ensureAudio, blip } from '../audio/sound.js';
import { setFov } from './env.js';
import { driftEffects } from './fx.js';
import { CAMS } from './camera.js';

export const race = { on:false, s:TR.straight / 2, v:0, dist:0, lap:0, lapT:0, best:null, crash:null, slip:0, side:0, yaw:0 };
export function raceParams() {
  const st = stats(state.config);
  return { vMax:20 + st.speed * 0.6, acc:12 + st.accel * 0.45, limit:40 + st.corner * 1.6 + st.stable * 0.8 };
}
export function placeCar() {
  const t = trackAt(race.s);
  let x = t.x, z = t.z;
  // Saat drift, mobil terdorong ke dinding luar (roller menempel dinding)
  if (t.curve) { const ox = t.x - t.cx, l = Math.hypot(ox, t.z); x += ox / l * race.side; z += t.z / l * race.side; }
  race.yaw = t.yaw;
  car.position.set(x, 0.4, z);
  car.rotation.set(0, t.yaw + race.slip * 0.32, 0);
}
btnRace.onclick = () => {
  if (invalid()) { toast('Rakitan belum valid. Perbaiki part yang tidak cocok di Garasi dulu.'); return; }
  ensureAudio();
  race.on = !race.on;
  btnRace.textContent = race.on ? 'Berhenti' : 'Mulai Balap';
  if (race.on) { race.lapT = 0; race.dist = 0; }
};
btnCam.onclick = () => {
  state.camMode = (state.camMode + 1) % CAMS.length;
  btnCam.textContent = `Kamera: ${CAMS[state.camMode]}`;
  const free = CAMS[state.camMode] === 'Atas';
  controls.enabled = free;
  if (free) { controls.target.set(0, 0, 0); camera.position.set(0, 120, 90); setFov(36); }
};
export function updateRace(dt) {
  const P = raceParams();
  if (race.crash) {
    const c = race.crash;
    c.t += dt;
    c.vel.y -= 70 * dt;
    car.position.addScaledVector(c.vel, dt);
    if (car.position.y < 0.3) { car.position.y = 0.3; c.vel.multiplyScalar(0.55); c.vel.y = Math.abs(c.vel.y) * 0.35; c.spin.multiplyScalar(0.6); }
    car.rotation.x += c.spin.x * dt; car.rotation.y += c.spin.y * dt; car.rotation.z += c.spin.z * dt;
    if (c.t > 2.6) { race.crash = null; race.v = 0; race.s = TR.straight / 2; race.dist = 0; race.lapT = 0; race.slip = race.side = 0; placeCar(); }
    return;
  }
  if (race.on) race.v = Math.min(P.vMax, race.v + P.acc * dt * (1 - 0.5 * race.v / P.vMax));
  else race.v = Math.max(0, race.v - 40 * dt);
  race.s += race.v * dt;
  if (race.on) {
    race.lapT += dt;
    race.dist += race.v * dt;
    if (race.dist >= TRACK_LEN) {
      race.dist -= TRACK_LEN;
      race.lap++;
      const rec = race.best === null || race.lapT < race.best;
      if (rec) race.best = race.lapT;
      toast(`LAP ${race.lap} · ${race.lapT.toFixed(2)} detik${rec ? ' · REKOR BARU!' : ''}`);
      blip(rec ? 880 : 660, 0.15);
      race.lapT = 0;
    }
  }
  const t = trackAt(race.s);
  const ratio = t.curve ? race.v * race.v / TR.r / P.limit : 0;
  race.slip += (THREE.MathUtils.clamp((ratio - 0.55) / 0.45, 0, 1) - race.slip) * Math.min(1, dt * 5);
  race.side += (race.slip * 1.1 - race.side) * Math.min(1, dt * 4);
  if (ratio > 1) {
    const out = new THREE.Vector3(t.x - t.cx, 0, t.z).normalize();
    const fwd = new THREE.Vector3(Math.cos(t.yaw), 0, -Math.sin(t.yaw));
    race.crash = { t:0, vel:fwd.multiplyScalar(race.v * 0.75).addScaledVector(out, race.v * 0.45).setY(22), spin:new THREE.Vector3(7, 3, 5) };
    race.on = false; race.slip = race.side = 0;
    btnRace.textContent = 'Mulai Balap';
    toast('KELUAR LINTASAN! Terlalu kencang di tikungan. Turunkan kecepatan, atau pasang roller dan plate yang lebih mantap.');
    blip(160, 0.4);
    return;
  }
  placeCar();
  if (race.slip > 0.25) driftEffects(race.slip, 0.4, car.rotation.y, true);
}
