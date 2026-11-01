// =====================================================================
// MODE: GARASI / STUDIO / LINTASAN
// =====================================================================
import * as THREE from 'three';
import { btnExplode, btnSpin, btnRace } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { state } from '../state.js';
import { camera, controls } from '../core/scene.js';
import { turn } from '../world/studio.js';
import { TR } from '../world/track.js';
import { car, parts } from '../car/build.js';
import { toggleMotor } from '../audio/sound.js';
import { applyEnv, setFov, resetCar } from './env.js';
import { clearSkids } from './fx.js';
import { POVS, CAMS } from './camera.js';
import { race, placeCar } from './race.js';
import { stopDrive } from './drive.js';

function setMode(m) {
  if (m === state.mode) return;
  state.mode = m;
  document.body.classList.toggle('track', m === 'lintasan');
  document.body.classList.toggle('studio', m === 'studio');
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  parts.forEach(p => p.exT = 0);
  btnExplode.classList.remove('on');
  if (state.motorOn) toggleMotor();
  Object.assign(race, { on:false, crash:null, v:0, s:TR.straight / 2, dist:0, lap:0, lapT:0, slip:0, side:0 });
  btnRace.textContent = 'Mulai Balap';
  stopDrive(false);
  clearSkids();
  turn.rotation.y = 0;
  state.floorHidden = false;
  controls.autoRotate = false; btnSpin.classList.remove('on');
  setFov(36);
  if (m === 'lintasan') {
    placeCar();
    state.camYaw = car.rotation.y;
    controls.enabled = CAMS[state.camMode] === 'Atas';
    camera.position.set(-20, 20, TR.r + 50);
    if (controls.enabled) { controls.target.set(0, 0, 0); camera.position.set(0, 120, 90); }
  } else {
    resetCar();
    controls.enabled = true;
    controls.target.set(0, 3, 0);
    state.camGoal = new THREE.Vector3(...POVS['3/4']);
    if (m === 'studio') toast('Tekan W A S D untuk mengemudi bebas. SPASI = rem tangan (drift), R = kembali ke meja putar.');
  }
  applyEnv();
}
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
