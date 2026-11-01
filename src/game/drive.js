// =====================================================================
// STUDIO: mengemudi bebas dengan WASD (mode bebas, dengan drift)
// =====================================================================
import * as THREE from 'three';
import { pick } from '../data/catalog.js';
import { stats } from '../data/rules.js';
import { btnExplode, btnSpin } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { state, invalid } from '../state.js';
import { controls } from '../core/scene.js';
import { turn } from '../world/studio.js';
import { car, parts, wheelSpinners } from '../car/build.js';
import { ensureAudio } from '../audio/sound.js';
import { setFov, resetCar } from './env.js';
import { clearSkids, driftEffects } from './fx.js';
import { POVS } from './camera.js';

const keys = {};
export const drive = { active:false, follow:true, h:0, vel:new THREE.Vector3(), steer:0, slip:0, vF:0 };
const DRIVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (state.mode !== 'studio') return;
  if (DRIVE_KEYS.includes(e.code)) { e.preventDefault(); startDrive(); }
  if (e.code === 'KeyR') stopDrive(true);
  if (e.code === 'KeyV' && drive.active) {
    drive.follow = !drive.follow;
    controls.enabled = !drive.follow;
    if (!drive.follow) { controls.target.copy(car.position); setFov(36); }
  }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function startDrive() {
  if (drive.active) return;
  if (invalid()) { toast('Rakitan belum valid. Perbaiki part yang tidak cocok dulu.'); return; }
  parts.forEach(p => p.exT = 0);
  btnExplode.classList.remove('on');
  ensureAudio();
  Object.assign(drive, { active:true, follow:true, h:car.rotation.y, steer:0, slip:0, vF:0 });
  drive.vel.set(0, 0, 0);
  state.camYaw = drive.h;
  controls.enabled = false;
  controls.autoRotate = false; btnSpin.classList.remove('on');
  document.body.classList.add('driving');
}
export function stopDrive(backToTable) {
  const was = drive.active;
  drive.active = false;
  document.body.classList.remove('driving');
  if (was && backToTable) {
    resetCar();
    turn.rotation.y = 0;
    clearSkids();
    controls.enabled = true;
    controls.target.set(0, 3, 0);
    state.camGoal = new THREE.Vector3(...POVS['3/4']);
    setFov(36);
  }
}
export function driveParams() {
  const st = stats(state.config);
  return { vMax:20 + st.speed * 0.6, acc:14 + st.accel * 0.5, grip:4 + st.corner * 0.06 + st.stable * 0.02 };
}
const fwdV = new THREE.Vector3(), sideV = new THREE.Vector3();
export function updateDrive(dt) {
  const P = driveParams();
  const up = keys.KeyW || keys.ArrowUp, down = keys.KeyS || keys.ArrowDown;
  const left = keys.KeyA || keys.ArrowLeft, right = keys.KeyD || keys.ArrowRight, hand = keys.Space;
  drive.steer += ((left ? 1 : 0) - (right ? 1 : 0) - drive.steer) * Math.min(1, dt * 7);
  // Arah hadap berubah dulu, kecepatan menyusul sesuai cengkeraman ban -> muncul selip (drift)
  const vF0 = drive.vel.dot(fwdV.set(Math.cos(drive.h), 0, -Math.sin(drive.h)));
  drive.h += drive.steer * 2.3 * (hand ? 1.45 : 1) * THREE.MathUtils.clamp(vF0 / 14, -1, 1) * dt;
  fwdV.set(Math.cos(drive.h), 0, -Math.sin(drive.h));
  sideV.set(Math.sin(drive.h), 0, Math.cos(drive.h));
  let vF = drive.vel.dot(fwdV), vL = drive.vel.dot(sideV);
  if (up) vF += P.acc * (1 - Math.max(0, vF) / P.vMax) * dt;
  if (down) vF -= (vF > 0 ? 45 : 16) * dt;
  if (!up && !down) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 7 * dt);
  if (hand) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 9 * dt);
  vF = Math.max(vF, -P.vMax * 0.35);
  vL *= Math.exp(-(hand ? 1.1 : P.grip) * dt);
  drive.vel.copy(fwdV).multiplyScalar(vF).addScaledVector(sideV, vL);
  car.position.addScaledVector(drive.vel, dt);
  const d = Math.hypot(car.position.x, car.position.z);
  if (d > 170) { car.position.x *= 170 / d; car.position.z *= 170 / d; drive.vel.multiplyScalar(-0.3); }
  const floorY = d < 15.2 ? 0.3 : 0;
  car.position.y = floorY;
  drive.vF = vF;
  drive.slip += (THREE.MathUtils.clamp((Math.abs(vL) - 3) / 10, 0, 1) - drive.slip) * Math.min(1, dt * 8);
  car.rotation.set(THREE.MathUtils.clamp(-vL * 0.006, -0.07, 0.07), drive.h, 0);
  for (const p of parts) if (p.slot === 'wheel' && p.base.x > 0) p.g.rotation.y = drive.steer * 0.4;
  wheelSpinners.forEach(w => w.rotation.z -= vF / pick(state.config).wheel.r * dt);
  if (drive.slip > 0.15) driftEffects(drive.slip, floorY, drive.h, false);
}
export const driveHud = document.getElementById('driveHud');
