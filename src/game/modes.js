// =====================================================================
// MODE: GARASI / STUDIO / LINTASAN
// =====================================================================
import * as THREE from 'three';
import { btnExplode, btnSpin } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { state } from '../state.js';
import { scene, camera, controls, key } from '../core/scene.js';
import { turn } from '../world/studio.js';
import { car, parts } from '../car/build.js';
import { toggleMotor } from '../audio/sound.js';
import { applyEnv, setFov, resetCar } from './env.js';
import { clearSkids } from './fx.js';
import { POVS, CAMS } from './camera.js';
import { race, resetRace, placeCar, topView } from './race.js';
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
  resetRace();
  stopDrive(false);
  clearSkids();
  turn.rotation.y = 0;
  state.floorHidden = false;
  controls.autoRotate = false; btnSpin.classList.remove('on');
  setFov(36);
  if (m === 'lintasan') {
    placeCar();
    state.camYaw = race.yaw;
    controls.enabled = CAMS[state.camMode] === 'Atas';
    // Lintasan jauh lebih luas dari meja: kabut, jarak pandang, dan zoom kamera bebas diperbesar
    scene.fog.near = 160; scene.fog.far = 650; camera.far = 1400; camera.updateProjectionMatrix();
    controls.maxDistance = 600;
    camera.position.set(car.position.x - 30, car.position.y + 20, car.position.z + 40);
    if (controls.enabled) topView();
  } else {
    resetCar();
    scene.fog.near = 45; scene.fog.far = 110; camera.far = 300; camera.updateProjectionMatrix();
    controls.maxDistance = 70;
    key.position.set(14, 26, 12); key.target.position.set(0, 0, 0); key.target.updateMatrixWorld();
    controls.enabled = true;
    controls.target.set(0, 3, 0);
    state.camGoal = new THREE.Vector3(...POVS['3/4']);
    if (m === 'studio') toast('Tekan W A S D untuk mengemudi bebas. SPASI = rem tangan (drift), R = kembali ke meja putar.');
  }
  applyEnv();
}
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
