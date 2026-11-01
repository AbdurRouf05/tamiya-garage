// State bersama yang diubah lintas modul (import ES hanya bisa dibaca, jadi disimpan sebagai properti objek)
import { PRESETS } from './data/presets.js';
import { check } from './data/rules.js';

export const state = {
  presetIdx: 0,
  config: { ...PRESETS[0].cfg },     // id part per slot
  livery: { ...PRESETS[0].liv },
  mode: 'garasi',                    // 'garasi' | 'studio' | 'lintasan'
  camGoal: null,                     // tujuan kamera saat pindah POV
  floorHidden: false,                // lantai disembunyikan saat POV Bawah
  camMode: 0, camYaw: 0,             // kamera balap
  selected: null,                    // part yang sedang dipilih
  motorOn: false, motorSpeed: 0,
};
try {
  const saved = JSON.parse(localStorage.getItem('m4wd-garage') || 'null');
  if (saved) { state.config = saved.config; state.livery = saved.livery; state.presetIdx = saved.presetIdx; }
} catch {}

export const save = () => {
  try { localStorage.setItem('m4wd-garage', JSON.stringify({ config:state.config, livery:state.livery, presetIdx:state.presetIdx })); } catch {}
};
export const invalid = () => check(state.config).some(r => r.level === 'error');
