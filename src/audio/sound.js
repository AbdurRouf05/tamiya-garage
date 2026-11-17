// =====================================================================
// SUARA: dinamo FA-130 (putaran rotor + komutator 3 kutub, rengekan pinion 8T,
// desis sikat karbon), decit ban, dan blip UI. Web Audio murni, tanpa file suara.
// =====================================================================
import { btnMotor } from '../ui/dom.js';
import { state } from '../state.js';
import { opt } from '../data/catalog.js';

// Putaran bebas (rpm) per dinamo kira-kira mengikuti data Tamiya: Torque-Tuned ±14.000,
// Hyper-Dash ±19.000, Sprint/Mach-Dash ±22.000. spd di katalog 5..10.
export const motorRevMax = spd => 7000 + 1500 * spd;   // rpm
const PINION_TEETH = 8;

let audio, master, synth;

function noiseBuffer(ctx, sec = 2) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
  const d = b.getChannelData(0);
  // derau agak "merah" (filter satu kutub) supaya tidak terlalu mendesis
  let y = 0;
  for (let i = 0; i < d.length; i++) { y = 0.86 * y + 0.14 * (Math.random() * 2 - 1); d[i] = y * 2.2; }
  return b;
}

// Bangun graf synth di context mana pun (AudioContext atau OfflineAudioContext untuk uji).
// Hasil: { set(level, s, spd, ratio, t), screech(v, t), out }
export function createSynth(ctx, dest = ctx.destination) {
  const now = ctx.currentTime;
  const out = ctx.createGain(); out.gain.value = 1;
  // Kompresor + batas lunak: puncak tidak pernah pecah
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 6;
  comp.attack.value = 0.004; comp.release.value = 0.2;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(1.2 * x) / Math.tanh(1.2); }
  shaper.curve = curve;
  out.connect(comp); comp.connect(shaper); shaper.connect(dest);

  // --- Rotor: satu osilator dengan harmonik khas dinamo 3 kutub (6 komutasi per putaran)
  const N = 25, re = new Float32Array(N), im = new Float32Array(N);
  const amp = { 1:0.35, 2:0.25, 3:0.45, 4:0.12, 5:0.1, 6:1.0, 7:0.12, 9:0.18, 12:0.5, 18:0.22, 24:0.1 };
  for (const [k, a] of Object.entries(amp)) im[k] = a;
  const rotor = ctx.createOscillator();
  rotor.setPeriodicWave(ctx.createPeriodicWave(re, im));
  const rotorG = ctx.createGain(); rotorG.gain.value = 0.32;
  // getar kecil (rotor tidak seimbang sempurna)
  const wob = ctx.createOscillator(); wob.frequency.value = 7.3;
  const wobAmt = ctx.createGain(); wobAmt.gain.value = 0;
  wob.connect(wobAmt); wobAmt.connect(rotor.frequency);

  // --- Rengekan gear: pinion 8T bertaut dengan counter gear (frekuensi = 8 × putaran/detik)
  const mesh = ctx.createOscillator(); mesh.type = 'triangle';
  const meshG = ctx.createGain(); meshG.gain.value = 0.22;
  // modulasi amplitudo pelan oleh putaran rotor (gear sedikit eksentrik) → dengung alami
  const meshAm = ctx.createGain(); meshAm.gain.value = 0.06;
  rotor.connect(meshAm); meshAm.connect(meshG.gain);
  const meshBp = ctx.createBiquadFilter(); meshBp.type = 'bandpass'; meshBp.Q.value = 2.5;
  // tahap kedua (counter kecil ke spur) lebih rendah dan lebih pelan
  const mesh2 = ctx.createOscillator(); mesh2.type = 'sine';
  const mesh2G = ctx.createGain(); mesh2G.gain.value = 0.1;

  // --- Sikat karbon: derau band-pass, didenyutkan oleh komutasi
  const brush = ctx.createBufferSource(); brush.buffer = noiseBuffer(ctx); brush.loop = true;
  const brushBp = ctx.createBiquadFilter(); brushBp.type = 'bandpass'; brushBp.Q.value = 0.9;
  const brushG = ctx.createGain(); brushG.gain.value = 0.05;
  const brushAm = ctx.createGain(); brushAm.gain.value = 0.03;
  rotor.connect(brushAm); brushAm.connect(brushG.gain);

  // --- Rantai motor: buang dengung rendah, haluskan desis tinggi, lalu volume
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; hp.Q.value = 0.6;
  const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.Q.value = 1.2; body.gain.value = 4; body.frequency.value = 1800;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500; lp.Q.value = 0.5;
  const motorG = ctx.createGain(); motorG.gain.value = 0;
  rotor.connect(rotorG); rotorG.connect(hp);
  mesh.connect(meshBp); meshBp.connect(meshG); meshG.connect(hp);
  mesh2.connect(mesh2G); mesh2G.connect(hp);
  brush.connect(brushBp); brushBp.connect(brushG); brushG.connect(hp);
  hp.connect(body); body.connect(lp); lp.connect(motorG); motorG.connect(out);

  // --- Decit ban
  const tire = ctx.createBufferSource(); tire.buffer = brush.buffer; tire.loop = true;
  const tireBp = ctx.createBiquadFilter(); tireBp.type = 'bandpass'; tireBp.frequency.value = 2300; tireBp.Q.value = 6;
  const tireG = ctx.createGain(); tireG.gain.value = 0;
  tire.connect(tireBp); tireBp.connect(tireG); tireG.connect(out);

  // frekuensi awal tidak nol (hindari lonjakan saat pertama di-set)
  const f0 = 20;
  rotor.frequency.value = f0; mesh.frequency.value = f0 * PINION_TEETH; mesh2.frequency.value = f0 * 2.2;
  meshBp.frequency.value = f0 * PINION_TEETH; brushBp.frequency.value = 3000;
  [rotor, wob, mesh, mesh2, brush, tire].forEach(n => n.start(now));

  let lastLevel = 0;
  return {
    out,
    // level 0..1 (volume/arus), s 0..1 (fraksi putaran bebas), spd = kelas dinamo, ratio = rasio gear
    set(level, s, spd = 7, ratio = 4, t = ctx.currentTime) {
      level = Math.max(0, Math.min(1, level || 0));
      s = Math.max(0, Math.min(1.15, s || 0));
      const rev = Math.max(4, motorRevMax(spd) / 60 * s);          // putaran per detik
      const tc = 0.05;
      rotor.frequency.setTargetAtTime(rev, t, tc);
      mesh.frequency.setTargetAtTime(rev * PINION_TEETH, t, tc);
      meshBp.frequency.setTargetAtTime(Math.min(9000, rev * PINION_TEETH), t, tc);
      mesh2.frequency.setTargetAtTime(rev * PINION_TEETH / (ratio * 0.9), t, tc);
      wobAmt.gain.setTargetAtTime(rev * 0.006, t, 0.1);
      // dinamo kencang: sikat lebih "berpasir", resonansi badan naik mengikuti putaran
      brushBp.frequency.setTargetAtTime(Math.min(8000, 1800 + rev * 14), t, tc);
      brushG.gain.setTargetAtTime(0.03 + 0.01 * (spd - 5) * s, t, 0.08);
      body.frequency.setTargetAtTime(Math.min(5000, 600 + rev * 6), t, tc);
      // volume naik dengan putaran; serangan dan lepas halus (tanpa klik)
      const g = 0.11 * level * (0.25 + 0.75 * Math.min(1, s));
      motorG.gain.setTargetAtTime(g, t, level > lastLevel ? 0.04 : 0.09);
      lastLevel = level;
    },
    screech(v, t = ctx.currentTime) {
      v = Math.max(0, Math.min(1, v || 0));
      tireG.gain.setTargetAtTime(0.14 * v, t, 0.05);
      tireBp.frequency.setTargetAtTime(2000 + 600 * Math.sin(t * 9), t, 0.06);
    },
  };
}

export function ensureAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  audio = new AudioContext();
  master = audio.createGain(); master.gain.value = 0.9; master.connect(audio.destination);
  synth = createSynth(audio, master);
}
// level 0..1 = volume, rpm 0..1 = fraksi putaran bebas dinamo yang terpasang
export function setMotorSound(level, rpm) {
  if (!synth) return;
  const m = opt('motor', state.config.motor), g = opt('gear', state.config.gear);
  synth.set(level, rpm, m ? m.spd : 7, g ? g.ratio : 4);
}
export function setScreech(v) {
  if (synth) synth.screech(v);
}
export function blip(freq, dur) {
  if (!audio) return;
  const t = audio.currentTime;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.006);            // serangan 6 ms: tanpa klik
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(synth.out); o.start(t); o.stop(t + dur + 0.02);
  o.onended = () => { o.disconnect(); g.disconnect(); };
}
export function toggleMotor() {
  ensureAudio();
  state.motorOn = !state.motorOn;
  btnMotor.classList.toggle('on', state.motorOn);
  btnMotor.textContent = state.motorOn ? 'Matikan Dinamo' : 'Nyalakan Dinamo';
}
btnMotor.onclick = toggleMotor;
document.addEventListener('pointerdown', ensureAudio, { once:true });
