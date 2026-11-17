// =====================================================================
// KAMERA / POV
// =====================================================================
import * as THREE from 'three';
import { btnSpin } from '../ui/dom.js';
import { state } from '../state.js';
import { camera, controls } from '../core/scene.js';
import { car } from '../car/build.js';
import { applyEnv, setFov } from './env.js';

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

export const POVS = { '3/4':[25, 15, 29], 'Depan':[34, 7, 0.01], 'Belakang':[-34, 7, 0.01], 'Samping':[0.01, 6, 36], 'Atas':[0.01, 44, 0.01], 'Bawah':[0.01, -30, 0.01] };
const povEl = document.getElementById('pov');
for (const [name, pos] of Object.entries(POVS)) {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => {
    state.camGoal = new THREE.Vector3(...pos);
    controls.autoRotate = false; btnSpin.classList.remove('on');
    // Lihat dari bawah: lantai disembunyikan sementara
    state.floorHidden = name === 'Bawah';
    applyEnv();
  };
  povEl.appendChild(b);
}
controls.addEventListener('start', () => { state.camGoal = null; });
// Lantai muncul lagi hanya saat user sendiri memutar kamera ke atas, bukan selama kamera masih meluncur ke POV Bawah
controls.addEventListener('change', () => { if (state.floorHidden && !(state.camGoal && state.camGoal.y < 0) && camera.position.y > 0.5) { state.floorHidden = false; applyEnv(); } });
export const CAMS = ['Kejar', 'TV', 'Onboard', 'Atas'];
// Kamera balap: kejar (halus, FOV melebar saat kencang), kamera TV pinggir trek, onboard, atau bebas dari atas
const TV_POSTS = [[-70, 20, 72], [70, 20, 72], [70, 22, -72], [-70, 22, -72], [0, 30, -84], [0, 26, 84]].map(p => new THREE.Vector3(...p));
export function updateFollowCam(dt, yawBase, speedFrac, style) {
  state.camYaw += Math.atan2(Math.sin(yawBase - state.camYaw), Math.cos(yawBase - state.camYaw)) * Math.min(1, dt * 4);
  const f = tmp.set(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
  const cy = car.position.y;
  if (style === 'Kejar') {
    tmp2.copy(car.position).addScaledVector(f, -22 - 4 * speedFrac);
    tmp2.y = cy + 8.5;
    camera.position.lerp(tmp2, Math.min(1, dt * 6));
    camera.lookAt(car.position.x + f.x * 12, cy + 2.2, car.position.z + f.z * 12);
    setFov(camera.fov + (52 + 16 * speedFrac - camera.fov) * Math.min(1, dt * 3));
  } else if (style === 'Onboard') {
    camera.position.copy(car.position).addScaledVector(f, 1.5);
    camera.position.y = cy + 6.4;
    camera.lookAt(car.position.x + f.x * 30, cy + 2, car.position.z + f.z * 30);
    setFov(camera.fov + (68 + 12 * speedFrac - camera.fov) * Math.min(1, dt * 3));
  } else if (style === 'TV') {
    let best = TV_POSTS[0];
    for (const p of TV_POSTS) if (p.distanceTo(car.position) < best.distanceTo(car.position)) best = p;
    camera.position.copy(best);
    camera.lookAt(car.position.x, cy + 2, car.position.z);
    const d = best.distanceTo(car.position);
    setFov(THREE.MathUtils.clamp(2 * Math.atan(13 / d) * 180 / Math.PI, 9, 40));
  }
}
export function pullCamera(out) {
  const dir = camera.position.clone().sub(controls.target);
  dir.y = Math.max(dir.y, 8);
  state.camGoal = dir.normalize().multiplyScalar(out ? 50 : 41);
}
