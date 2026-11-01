// Model 3D asli (STL -> Blender -> GLB Draco -> base64 di models/web/*.js)
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export const MODEL_GEO = {};
export async function loadModels() {
  const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  for (const [key, b64] of Object.entries(window.MODELS || {})) {
    const bin = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
    const gltf = await loader.parseAsync(bin.buffer, '');
    const geos = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      geo.computeBoundingBox();
      geos[o.name] = geo;
    });
    MODEL_GEO[key] = geos;
  }
}
