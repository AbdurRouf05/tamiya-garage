// =====================================================================
// LOOP
// =====================================================================
import * as THREE from 'three';
import { pick } from '../data/catalog.js';
import { $ } from '../ui/dom.js';
import { state } from '../state.js';
import { renderer, scene, camera, controls, GROUND } from '../core/scene.js';
import { turn } from '../world/studio.js';
import { trackAt } from '../world/track.js';
import { car, parts, spinners, wheelSpinners } from '../car/build.js';
import { setMotorSound, setScreech } from '../audio/sound.js';
import { updateFx } from './fx.js';
import { CAMS, updateFollowCam } from './camera.js';
import { race, raceParams, updateRace } from './race.js';
import { drive, driveParams, updateDrive, driveHud } from './drive.js';
import { updateCallouts } from '../ui/callouts.js';

const tmp2 = new THREE.Vector3();

const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clock = new THREE.Clock();
const manualBar = document.getElementById('manualBar');

export function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  // Tiap part punya status bongkar sendiri (ex), sehingga bisa dipasang satu per satu
  let e = 0, installed = 0;
  for (const p of parts) {
    p.ex += (p.exT - p.ex) * Math.min(1, dt * 3.2);
    if (p.local > 0) p.local = Math.max(0, p.local - dt * 1.6);
    const k = Math.max(ease(THREE.MathUtils.clamp(p.ex, 0, 1)), ease(Math.min(1, p.local)) * 1.3);
    // Semua part diangkat 3 satuan ekstra supaya tidak ada yang tembus ke bawah lantai
    p.g.position.copy(p.base).addScaledVector(p.explode, k);
    p.g.position.y += 3 * k;
    e = Math.max(e, ease(THREE.MathUtils.clamp(p.ex, 0, 1)));
    if (p.exT === 0) installed++;
  }
  const P = pick(state.config), power = P.motor.spd / 10;
  let vol = 0, rpm = 0, screech = 0;

  if (state.mode === 'lintasan') {
    updateRace(dt);
    const vMax = raceParams().vMax;
    rpm = race.crash ? 0 : race.v / vMax;
    vol = race.v > 0.5 ? 1 : 0;
    screech = race.slip;
    wheelSpinners.forEach(w => w.rotation.z -= race.v / P.wheel.r * dt);
    if (trackAt(race.s).curve) spinners.forEach(([o, axis]) => { if (axis === 'y') o.rotation.y += race.v * 0.3 * dt; });
    $('hLap').textContent = race.lap;
    $('hTime').textContent = race.lapT.toFixed(2);
    $('hBest').textContent = race.best === null ? '—' : race.best.toFixed(2);
    $('hSpd').textContent = Math.round(race.v * 0.8);
  } else if (state.mode === 'studio' && drive.active) {
    updateDrive(dt);
    const vMax = driveParams().vMax;
    rpm = Math.min(1, Math.abs(drive.vF) / vMax);
    vol = 1;
    screech = drive.slip;
    driveHud.innerHTML = `<b>${Math.round(Math.abs(drive.vF) * 0.8)}</b> KM/JAM${drive.slip > 0.35 ? '<i>DRIFT!</i>' : ''}`;
  } else {
    controls.target.y += ((3 + 5.5 * e) - controls.target.y) * Math.min(1, dt * 4);
    if (state.camGoal) {
      tmp2.copy(state.camGoal).multiplyScalar(1 + 0.5 * e);
      tmp2.y += controls.target.y - 3;
      camera.position.lerp(tmp2, Math.min(1, dt * 4));
      if (camera.position.distanceTo(tmp2) < 0.05) state.camGoal = null;
    }
    state.motorSpeed += ((state.motorOn ? 1 : 0) - state.motorSpeed) * Math.min(1, dt * 1.5);
    if (state.motorSpeed > 0.001) {
      spinners.forEach(([o, axis, sp]) => o.rotation[axis] += sp * state.motorSpeed * power * dt);
      wheelSpinners.forEach(w => w.rotation.z -= 14 * state.motorSpeed * power * (4 / P.gear.ratio) * dt);
      car.position.y = GROUND + Math.sin(clock.elapsedTime * 60) * 0.02 * state.motorSpeed;
    }
    rpm = state.motorSpeed;   // fraksi putaran bebas; kelas dinamo diterapkan di sound.js
    vol = state.motorSpeed;
    if (state.mode === 'studio') { turn.rotation.y += dt * 0.25; car.rotation.y = turn.rotation.y; }
  }
  setMotorSound(vol, rpm);
  setScreech(screech);
  updateFx(dt);

  if (state.mode === 'lintasan' && CAMS[state.camMode] !== 'Atas') updateFollowCam(dt, race.yaw, rpm, CAMS[state.camMode]);
  else if (state.mode === 'studio' && drive.active && drive.follow) updateFollowCam(dt, drive.h, rpm, 'Kejar');
  else controls.update();
  renderer.render(scene, camera);
  updateCallouts(e);

  const manual = state.mode !== 'lintasan' && parts.some(p => p.exT === 1);
  manualBar.style.opacity = manual ? 1 : 0;
  if (manual) manualBar.innerHTML = `RAKIT MANUAL · <b>${installed} / ${parts.length}</b> PART TERPASANG · KLIK PART UNTUK PASANG / LEPAS`;
  requestAnimationFrame(frame);
}
