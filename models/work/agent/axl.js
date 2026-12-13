const G = window.__g.MODEL_GEO; const out = {};
const S = G.super1;
const bc = S.wheel_bearing.boundingBox; out.bb = [bc.min.toArray(), bc.max.toArray()];
const cx = (bc.min.x + bc.max.x)/2, cy = (bc.min.y+bc.max.y)/2; out.bc=[cx,cy];
function minr(geo, ax, ay, zlo, zhi) { const p = geo.attributes.position; let m = 1e9, cnt=0;
  for (let i=0;i<p.count;i++){ const z=p.getZ(i); if (z<zlo||z>zhi) continue; const r=Math.hypot(p.getX(i)-ax,p.getY(i)-ay); if (r<m) m=r; }
  return m; }
out.bearing_bore = minr(S.wheel_bearing, cx, cy, -9, 9);
for (const ax of [5.4,-5.4]) out['sasis_'+ax] = [minr(S.sasis, ax, 0, -6, 6), minr(S.sasis, ax, 0, -2.5, 2.5), minr(S.sasis, ax,0,2.5,6)];
out.cover = minr(S.gear_cover, -5.4, 0, -9, 9);
out.bracket = minr(S.motor_bracket, -5.4, 0, -9, 9);
out.bumper = minr(S.rear_bumper, -5.4, 0, -9, 9);
for (const k of ['wheelCyclone','wheel3Spoke','wheel6Spoke']) { const g=G[k]; const b=g.rim.boundingBox, t=g.tire.boundingBox;
  out[k] = {rim:[b.min.toArray().map(v=>+v.toFixed(3)), b.max.toArray().map(v=>+v.toFixed(3))], tire:[t.min.toArray().map(v=>+v.toFixed(3)), t.max.toArray().map(v=>+v.toFixed(3))]}; }
const a = G.axleWheel.axle.boundingBox; out.axle=[a.min.toArray(),a.max.toArray()];
return out;
