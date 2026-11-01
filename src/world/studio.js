// =====================================================================
// STUDIO
// =====================================================================
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { canvasTex } from '../core/textures.js';
import { mat, mesh } from '../core/geometry.js';

export const studio = new THREE.Group();
studio.visible = false;
scene.add(studio);
const noiseTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#e8e8e6'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 12000; i++) { const v = 195 + Math.random() * 55 | 0; c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}, [16, 16]);
const sFloor = new THREE.Mesh(new THREE.CircleGeometry(220, 64), new THREE.MeshStandardMaterial({ map:noiseTex, roughness:0.95 }));
sFloor.rotation.x = -Math.PI / 2;
sFloor.receiveShadow = true;
studio.add(sFloor);
export const turn = new THREE.Group();
turn.add(mesh(new THREE.CylinderGeometry(15, 15.5, 0.3, 96), mat(0xdcdcdc, { roughness:0.3, metalness:0.2 }), [0, 0.15, 0]));
turn.add(mesh(new THREE.TorusGeometry(15.2, 0.08, 8, 120), mat(0x4a8cff, { emissive:0x1a3a80 }), [0, 0.31, 0], [Math.PI / 2, 0, 0]));
studio.add(turn);
