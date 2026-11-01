// ---- Efek: bekas ban (skid mark) dan partikel asap / percikan
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { car } from '../car/build.js';

const skidGeo = new THREE.PlaneGeometry(1.4, 0.7);
skidGeo.rotateX(-Math.PI / 2);
const skidMat = new THREE.MeshBasicMaterial({ color:0x111111, transparent:true, opacity:0.33, depthWrite:false });
const skids = [];
let skidIdx = 0;
for (let i = 0; i < 700; i++) { const m = new THREE.Mesh(skidGeo, skidMat); m.visible = false; scene.add(m); skids.push(m); }
function skid(pos, yaw, y) {
  const m = skids[skidIdx++ % skids.length];
  m.position.set(pos.x, y + 0.03, pos.z);
  m.rotation.y = yaw;
  m.visible = true;
}
export function clearSkids() { skids.forEach(m => m.visible = false); }

const fxGeo = new THREE.SphereGeometry(1, 8, 6);
const fx = [];
let fxIdx = 0;
for (let i = 0; i < 140; i++) {
  const m = new THREE.Mesh(fxGeo, new THREE.MeshBasicMaterial({ transparent:true, depthWrite:false }));
  m.visible = false;
  scene.add(m);
  fx.push({ m, life:0, max:1, vel:new THREE.Vector3(), type:'' });
}
function emit(type, pos, vel) {
  const p = fx[fxIdx++ % fx.length];
  p.type = type; p.life = 0; p.max = type === 'smoke' ? 1.3 : 0.35;
  p.vel.copy(vel);
  p.m.position.copy(pos);
  p.m.material.color.setHex(type === 'smoke' ? 0xd8d8d8 : 0xffb030);
  p.m.scale.setScalar(type === 'smoke' ? 0.6 : 0.12);
  p.m.visible = true;
}
export function updateFx(dt) {
  for (const p of fx) {
    if (!p.m.visible) continue;
    p.life += dt;
    const k = p.life / p.max;
    if (k >= 1) { p.m.visible = false; continue; }
    p.m.position.addScaledVector(p.vel, dt);
    if (p.type === 'smoke') { p.vel.y += 2 * dt; p.m.scale.setScalar(0.6 + k * 2.4); p.m.material.opacity = 0.42 * (1 - k); }
    else { p.vel.y -= 30 * dt; p.m.material.opacity = 1 - k; }
  }
}
const fxV = new THREE.Vector3(), fxV2 = new THREE.Vector3();
// Bekas ban + asap di kedua roda belakang, percikan di roller sisi luar
export function driftEffects(slip, y, yaw, sparks) {
  for (const s of [-1, 1]) {
    car.localToWorld(fxV.set(-5.4, 0.2, s * 4.55));
    skid(fxV, yaw, y);
    if (Math.random() < slip * 0.6) emit('smoke', fxV, fxV2.set((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3));
  }
  if (sparks && Math.random() < slip) {
    car.localToWorld(fxV.set(7.8, 2.0, 5.4));
    emit('spark', fxV, fxV2.set((Math.random() - 0.5) * 12, 6 + Math.random() * 6, (Math.random() - 0.5) * 12));
  }
}
