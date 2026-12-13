const T = window.__g.MODEL_GEO.rcTt01, o = {};
for (const k in T) { const b = T[k].boundingBox; o[k] = [b.min.toArray().map(v=>+v.toFixed(2)), b.max.toArray().map(v=>+v.toFixed(2))]; }
return o;
