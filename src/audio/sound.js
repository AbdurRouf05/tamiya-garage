// =====================================================================
// SUARA: rengekan dinamo + dengung gear + desis sikat karbon, dan decit ban
// =====================================================================
import { btnMotor } from '../ui/dom.js';
import { state } from '../state.js';

let audio, snd;
function noiseBuffer() {
  const b = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
export function ensureAudio() {
  if (audio) return;
  audio = new AudioContext();
  const master = audio.createGain(); master.gain.value = 0.9; master.connect(audio.destination);
  const whine = audio.createOscillator(); whine.type = 'sawtooth';       // putaran rotor
  const gearHum = audio.createOscillator(); gearHum.type = 'square';     // gigitan gear
  const wobble = audio.createOscillator(); wobble.frequency.value = 27;  // getaran kecil komutator
  const wobbleAmt = audio.createGain(); wobbleAmt.gain.value = 5;
  wobble.connect(wobbleAmt); wobbleAmt.connect(whine.frequency);
  const brush = audio.createBufferSource(); brush.buffer = noiseBuffer(); brush.loop = true;
  const brushBp = audio.createBiquadFilter(); brushBp.type = 'bandpass'; brushBp.Q.value = 1.4;
  const brushG = audio.createGain(); brushG.gain.value = 0.5;
  const gearG = audio.createGain(); gearG.gain.value = 0.25;
  const hp = audio.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
  const peak = audio.createBiquadFilter(); peak.type = 'peaking'; peak.Q.value = 5; peak.gain.value = 9;
  const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
  const motorG = audio.createGain(); motorG.gain.value = 0;
  whine.connect(hp); gearHum.connect(gearG); gearG.connect(hp);
  brush.connect(brushBp); brushBp.connect(brushG); brushG.connect(hp);
  hp.connect(peak); peak.connect(lp); lp.connect(motorG); motorG.connect(master);
  const tire = audio.createBufferSource(); tire.buffer = brush.buffer; tire.loop = true;
  const tireBp = audio.createBiquadFilter(); tireBp.type = 'bandpass'; tireBp.frequency.value = 2300; tireBp.Q.value = 7;
  const tireG = audio.createGain(); tireG.gain.value = 0;
  tire.connect(tireBp); tireBp.connect(tireG); tireG.connect(master);
  [whine, gearHum, wobble, brush, tire].forEach(n => n.start());
  snd = { whine, gearHum, brushBp, peak, motorG, tireBp, tireG };
}
export function setMotorSound(level, rpm) {
  if (!snd) return;
  const t = audio.currentTime, f = 140 + 1300 * rpm;
  snd.whine.frequency.setTargetAtTime(f, t, 0.06);
  snd.gearHum.frequency.setTargetAtTime(f * 0.42, t, 0.06);
  snd.brushBp.frequency.setTargetAtTime(f * 3.2, t, 0.06);
  snd.peak.frequency.setTargetAtTime(f * 2, t, 0.06);
  snd.motorG.gain.setTargetAtTime(0.045 * level * (0.35 + 0.65 * rpm), t, 0.05);
}
export function setScreech(v) {
  if (!snd) return;
  const t = audio.currentTime;
  snd.tireG.gain.setTargetAtTime(0.16 * v, t, 0.04);
  snd.tireBp.frequency.setTargetAtTime(2000 + 700 * Math.sin(t * 9), t, 0.05);
}
export function blip(freq, dur) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}
export function toggleMotor() {
  ensureAudio();
  state.motorOn = !state.motorOn;
  btnMotor.classList.toggle('on', state.motorOn);
  btnMotor.textContent = state.motorOn ? 'Matikan Dinamo' : 'Nyalakan Dinamo';
}
btnMotor.onclick = toggleMotor;
document.addEventListener('pointerdown', ensureAudio, { once:true });
