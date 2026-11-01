// =====================================================================
// SCENE: meja bengkel
// =====================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById('app').appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2219);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.fog = new THREE.Fog(0x2a2219, 45, 110);

export const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 300);
camera.position.set(25, 15, 29);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3, 0);
controls.enableDamping = true;
controls.autoRotateSpeed = 1.0;
controls.minDistance = 7;
controls.maxDistance = 70;

export const key = new THREE.DirectionalLight(0xffe6c8, 2.6);
key.position.set(14, 26, 12);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 6;
key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left:-26, right:26, top:26, bottom:-26 });
const rim = new THREE.DirectionalLight(0x9fc4ff, 1.1);
rim.position.set(-18, 12, -16);
const under = new THREE.DirectionalLight(0xffffff, 0.5);
under.position.set(0, -20, 0);
scene.add(key, rim, under, new THREE.HemisphereLight(0xffeedd, 0x3a2a1c, 0.5));
export const GROUND = 0.3;

function layout() {
  camera.aspect = innerWidth / innerHeight;
  if (innerWidth > 800) camera.setViewOffset(innerWidth, innerHeight, 15, 70, innerWidth, innerHeight);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
layout();
addEventListener('resize', layout);
