const T = window.__g.MODEL_GEO.terminals, o = {};
for (const k in T) { const b = T[k].boundingBox; o[k] = [b.min.toArray().map(v=>+v.toFixed(2)), b.max.toArray().map(v=>+v.toFixed(2))]; }
// B1: vertices histogram along y for z>1.9
const p = T.Terminal_B1.attributes.position; const ys = [];
for (let i=0;i<p.count;i++) if (p.getZ(i) > 1.9) ys.push(+p.getY(i).toFixed(1));
o.B1_high_y = [...new Set(ys)].sort((a,b)=>a-b);
const pm = window.__g.MODEL_GEO.fa130Pro['fa130-pro'].boundingBox; o.pro=[pm.min.toArray(),pm.max.toArray()];
const dm = window.__g.MODEL_GEO.massDamper; for (const k in dm) { const b=dm[k].boundingBox; o[k]=[b.min.toArray().map(v=>+v.toFixed(3)), b.max.toArray().map(v=>+v.toFixed(3))]; }
return o;
