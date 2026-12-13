const P = (await import('/src/data/presets.js')).PRESETS;
const m = await import('/tools/integrate/dump_scene.mjs');
const base = {...P[0].cfg}, out = [];
const V = [
  {wheel:'low', roller:'a9', plate:'frp', extra:'both'},
  {wheel:'large', roller:'a19', plate:'carbon', extra:'both', body:'wingModel'},
  {wheel:'small', roller:'p13', plate:'stock', extra:'spoiler'},
  {wheel:'large', roller:'a13', plate:'stock', extra:'none'},
];
for (let i = 0; i < V.length; i++) { window.__g.buildCar({...base, ...V[i]}, P[0].liv, []); out.push(await m.dump('var_' + i)); }
// TT-01 display bbox vs other tools
const {THREE, scene} = window.__g; let tt = null;
scene.traverse(o => { if (!tt && o.isGroup && o.children.length === 7 && o.children.every(c => c.isMesh)) tt = o; });
if (tt) { const b = new THREE.Box3().setFromObject(tt); out.push(['tt01', b.min.toArray().map(v=>+v.toFixed(2)), b.max.toArray().map(v=>+v.toFixed(2))]);
  const tb = new THREE.Box3(); for (const s of tt.parent.children) if (s !== tt) { tb.setFromObject(s); if (tb.intersectsBox(b)) out.push(['overlapTool', tb.min.toArray().map(v=>+v.toFixed(1)), tb.max.toArray().map(v=>+v.toFixed(1))]); } }
return out;
