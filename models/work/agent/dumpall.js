const P = (await import('/src/data/presets.js')).PRESETS;
const m = await import('/tools/integrate/dump_scene.mjs');
const TAG = new URLSearchParams(location.search).get('tag') || 'x'; const out = [];
for (let i = 0; i < P.length; i++) {
  window.__g.buildCar({...P[i].cfg}, P[i].liv, []);
  await new Promise(r => setTimeout(r, 200));
  out.push(await m.dump(TAG + '_' + i));
}
return out;
