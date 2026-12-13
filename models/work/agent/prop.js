const P = (await import('/src/data/presets.js')).PRESETS;
const m = await import('/tools/integrate/dump_scene.mjs');
const out = [];
for (const [x, y] of [[0, -1.05], [0.66, -1.05], [0, -0.62]]) {
  window.__propY = y; window.__propX = x;
  window.__g.buildCar({...P[0].cfg}, P[0].liv, []);
  out.push(await m.dump(`prop_${x}_${y}`));
}
return out;
