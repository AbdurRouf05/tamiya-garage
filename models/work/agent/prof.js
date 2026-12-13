const { THREE, MODEL_GEO:G } = window.__g;
function prof(geo, ax, nb) {
  const p = geo.attributes.position, b = geo.boundingBox, lo = b.min[ax], hi = b.max[ax], bins = Array.from({length:nb}, () => [1e9, -1e9, 0]);
  const o = ['x','y','z'].filter(a => a !== ax);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.min(nb - 1, Math.floor((v[ax] - lo) / (hi - lo + 1e-9) * nb)); const r = Math.hypot(v[o[0]], v[o[1]]); bins[k][0] = Math.min(bins[k][0], r); bins[k][1] = Math.max(bins[k][1], r); bins[k][2]++; }
  return bins.map((q, k) => `${(lo + (k + 0.5) * (hi - lo) / nb).toFixed(3)}: r ${q[0].toFixed(3)}..${q[1].toFixed(3)} n${q[2]}`).join('\n');
}
const R = [];
R.push('PROPELLER x', prof(G.axlePropeller.propeller_shaft, 'x', 30));
R.push('AXLE y', prof(G.axleWheel.axle, 'y', 10));
R.push('PINION x', prof(G.gearPinion.pinion, 'x', 8));
R.push('COUNTER x', prof(G.gearCounter.counter, 'x', 12));
R.push('COUNTER y', prof(G.gearCounter.counter, 'y', 12));
R.push('COUNTER z', prof(G.gearCounter.counter, 'z', 12));
R.push('SPUR x', prof(G.gearSpur.spur, 'x', 6));
R.push('R13 z', prof(G.roller13mm.roller, 'z', 8));
R.push('R19 z', prof(G.roller19mm.roller, 'z', 8));
R.push('DAMPw z', prof(G.massDamper.damper_weight, 'z', 6));
R.push('DAMPp z', prof(G.massDamper.damper_pole, 'z', 10));
R.push('BAT x', prof(G.batteryAa.body, 'x', 6));
R.push('BATT x', prof(G.batteryAa.terminals, 'x', 12));
for (const k of ['wheelCyclone','wheel3Spoke','wheel6Spoke']) for (const n of ['rim','tire']) R.push(k+' '+n+' y', prof(G[k][n], 'y', 16));
return R.join('\n');
