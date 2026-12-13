// Aturan kecocokan part dan hitungan statistik
import { SLOT_KEYS, pick, MOTOR_POS } from './catalog.js';

const RULES = [
  { slots:['chassis','motor'], level:'error', test:({chassis:c, motor:m}) => m.shaft !== c.shaft &&
    `${m.name} adalah dinamo ${m.shaft === 'single' ? 'single shaft' : 'double shaft (PRO)'}, sedangkan ${c.name} butuh dinamo ${c.shaft === 'single' ? 'single shaft' : 'PRO double shaft'}.` },
  { slots:['chassis','gear'], level:'error', test:({chassis:c, gear:g}) => !g.fits.includes(c.shaft) &&
    `Gear ${g.ratio}:1 tidak tersedia untuk sasis double shaft seperti ${c.name}.` },
  { slots:['roller','plate'], level:'error', test:({roller:r, plate:p}) => r.needsPlate && p.id === 'stock' &&
    'Roller 19 mm tidak muat di stay plastik bawaan. Pasang Plate FRP atau Karbon.' },
  { slots:['extra','plate'], level:'error', test:({extra:e, plate:p}) => e.damper && p.id === 'stock' &&
    'Mass damper butuh lubang di plate FRP atau Karbon. Bumper plastik bawaan tidak punya dudukannya.' },
  { slots:['extra','body'], level:'warn', test:({extra:e, body:b}) => e.spoiler && b.id.startsWith('wingModel') &&
    'Body ini sudah punya sayap lebar sendiri; sliding spoiler akan menempel di sayap itu.' },
  { slots:['body','chassis'], level:'error', test:({body:b, chassis:c}) => !b.mounts.includes(c.motor) &&
    `${b.name} tidak punya dudukan untuk sasis dinamo ${MOTOR_POS[c.motor]} (${c.name}).` },
  { slots:['wheel','body'], level:'warn', test:({wheel:w, body:b}) => w.id === 'large' && b.low &&
    'Roda besar bisa menggesek body rendah ini. Biasanya bagian body perlu dipotong.' },
  { slots:['motor','gear'], level:'warn', test:({motor:m, gear:g}) => m.spd >= 9 && g.ratio <= 3.7 &&
    'Kombinasi sangat kencang: mobil mudah terlempar keluar di tikungan atau tanjakan.' },
  { slots:['motor','battery'], level:'warn', test:({motor:m, battery:b}) => m.spd >= 9 && b.id === 'alk' &&
    'Dinamo sekencang ini cepat menguras alkaline. Sebaiknya pakai Ni-MH.' },
  { slots:['motor','gear'], level:'warn', test:({motor:m, gear:g}) => m.tq >= 9 && g.ratio >= 5 &&
    'Tenaga besar tapi top speed sangat rendah. Cocok untuk tanjakan, lambat di lintasan lurus.' },
];
export function check(cfg) {
  const p = pick(cfg), out = [];
  for (const r of RULES) { const msg = r.test(p); if (msg) out.push({ ...r, msg }); }
  return out;
}
export function optionProblem(slot, id, cfg) {
  const p = pick({ ...cfg, [slot]: id });
  for (const r of RULES) if (r.level === 'error' && r.slots.includes(slot)) { const m = r.test(p); if (m) return m; }
  return null;
}
export function stats(cfg) {
  const p = pick(cfg);
  const speed = p.motor.spd * 10 * (4.0 / p.gear.ratio) * p.wheel.speed * p.battery.boost;
  const accel = p.motor.tq * 10 * (p.gear.ratio / 4.0) * (1.75 / p.wheel.r) * p.battery.boost;
  const corner = (p.chassis.stab + p.wheel.stab + p.roller.stab + p.plate.stab) * 7 + 10;
  const weight = SLOT_KEYS.reduce((s, k) => s + (p[k].weight || 0), 0) + 24;
  const stable = Math.max(10, 100 - Math.max(0, speed - 60) * 0.8 - (p.wheel.id === 'large' ? 12 : 0) + p.plate.stab * 4);
  const c = v => Math.round(Math.min(100, v));
  return { speed:c(speed), accel:c(accel), corner:c(corner), stable:c(stable), weight };
}
