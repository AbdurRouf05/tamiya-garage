const G = window.__g.MODEL_GEO, out = [];
for (const k in G) for (const n in G[k]) { const g = G[k][n], b = g.boundingBox; out.push(k + '/' + n + ' v' + g.attributes.position.count + ' ' + b.min.toArray().map(v=>v.toFixed(3)).join(',') + ' .. ' + b.max.toArray().map(v=>v.toFixed(3)).join(',')); }
return out.join('\n');
