const {THREE, scene} = window.__g; let tt = null; const out = [];
scene.traverse(o => { if (!tt && o.isGroup && o.children.length === 7 && o.children.every(c => c.isMesh)) tt = o; });
const b = new THREE.Box3().setFromObject(tt); out.push(['tt01', b.min.toArray().map(v=>+v.toFixed(2)), b.max.toArray().map(v=>+v.toFixed(2))]);
const tb = new THREE.Box3(); for (const s of tt.parent.children) if (s !== tt) { tb.setFromObject(s); out.push([tb.intersectsBox(b) ? 'HIT' : '-', tb.min.toArray().map(v=>+v.toFixed(1)), tb.max.toArray().map(v=>+v.toFixed(1))]); }
return out;
