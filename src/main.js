// Titik masuk. Urutan import = urutan lapisan (data -> inti -> dunia -> mobil -> permainan -> UI),
// jadi kode tingkat atas tiap modul berjalan dengan urutan yang sama seperti versi satu file.
import * as THREE from 'three';
import { SLOT_KEYS, opt } from './data/catalog.js';
import { PRESETS } from './data/presets.js';
import { toast } from './ui/toast.js';
import { state } from './state.js';
import { renderer, scene, camera, controls } from './core/scene.js';
import { MODEL_GEO, loadModels } from './core/models.js';
import { addDisplayModels } from './world/garage.js';
import './world/studio.js';
import './world/track.js';
import { car, parts, buildCar, ORDER } from './car/build.js';
import './audio/sound.js';
import './game/camera.js';
import './game/race.js';
import './game/drive.js';
import './game/modes.js';
import './ui/callouts.js';
import './ui/interaction.js';
import { renderPanel } from './ui/panel.js';
import './ui/visibility.js';
import { frame } from './game/loop.js';

// Alat ukur performa: buka /?debug lalu pakai window.__g di konsol
if (location.search.includes('debug')) window.__g = { THREE, renderer, scene, camera, controls, car, MODEL_GEO, buildCar, state, get parts() { return parts; } };

// Simpanan lama bisa berisi id part yang sudah tidak ada; kembalikan ke preset 1 bila begitu
if (!SLOT_KEYS.every(k => opt(k, state.config[k]))) { state.config = { ...PRESETS[0].cfg }; state.livery = { ...PRESETS[0].liv }; state.presetIdx = 0; }
buildCar(state.config, state.livery, SLOT_KEYS);
parts.forEach(p => p.local = 1 + ORDER.indexOf(p.slot) * 0.35);
renderPanel();
frame();
// Model 3D detail dimuat di belakang; setelah siap, mobil dirakit ulang memakai model itu
loadModels()
  .then(() => { buildCar(state.config, state.livery, []); renderPanel(); addDisplayModels(MODEL_GEO); })
  .catch(err => { console.error(err); toast('Model 3D detail gagal dimuat (perlu internet untuk dekoder Draco). Memakai versi kode.'); });
