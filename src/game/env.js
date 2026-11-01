// Lingkungan per mode (latar, lantai, lampu), FOV kamera, dan posisi awal mobil
import { state } from '../state.js';
import { scene, camera, key, GROUND } from '../core/scene.js';
import { table, cutMat, tools } from '../world/garage.js';
import { studio } from '../world/studio.js';
import { track } from '../world/track.js';
import { car, parts } from '../car/build.js';

export function applyEnv() {
  const st = state.mode === 'studio';
  scene.background.setHex(st ? 0xeeeeec : 0x2a2219);
  scene.fog.color.setHex(st ? 0xeeeeec : 0x2a2219);
  table.visible = !st && !state.floorHidden;
  cutMat.visible = tools.visible = state.mode === 'garasi' && !state.floorHidden;
  studio.visible = st && !state.floorHidden;
  track.visible = state.mode === 'lintasan';
  key.color.setHex(st ? 0xffffff : 0xffe6c8);
  key.intensity = st ? 2.2 : 2.6;
}
export function setFov(fov) {
  if (Math.abs(camera.fov - fov) < 0.05) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}
export function resetCar() {
  car.rotation.set(0, 0, 0);
  car.position.set(0, GROUND, 0);
  for (const p of parts) if (p.slot === 'wheel') p.g.rotation.y = 0;
}
