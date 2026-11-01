// =====================================================================
// SEMBUNYIKAN UI PER PANEL (tombol × di tiap panel, menu "UI", tombol H)
// =====================================================================
import './callouts.js'; // elemen .note dibuat di sana sebelum applyUi() di bawah

const UI_PANELS = { brand:'Judul', modes:'Pilihan mode', garage:'Panel part', side:'Panel mesin', presets:'Kartu mesin', hint:'Petunjuk kontrol', hud:'Papan waktu balap', trackCtl:'Tombol balap', note:'Kredit' };
let uiHidden = {};
try { uiHidden = JSON.parse(localStorage.getItem('m4wd-ui') || '{}'); } catch {}
const uiMenu = document.getElementById('uiMenu');
function applyUi() {
  for (const id of Object.keys(UI_PANELS)) document.getElementById(id).classList.toggle('ui-hidden', !!uiHidden[id]);
  document.getElementById('callouts').classList.toggle('ui-hidden', !!uiHidden.notes);
  document.querySelectorAll('.note').forEach(n => n.classList.toggle('ui-hidden', !!uiHidden.notes));
  try { localStorage.setItem('m4wd-ui', JSON.stringify(uiHidden)); } catch {}
  renderUiMenu();
}
function renderUiMenu() {
  const items = { ...UI_PANELS, notes:'Catatan part (exploded)' };
  uiMenu.innerHTML = Object.entries(items).map(([id, label]) =>
    `<label><input type="checkbox" data-id="${id}" ${uiHidden[id] ? '' : 'checked'}> ${label}</label>`).join('')
    + '<div class="row"><button id="uiAllOff">Sembunyikan semua</button><button id="uiAllOn">Tampilkan semua</button></div>'
    + '<small>Tombol H: sembunyikan / tampilkan semua UI</small>';
  uiMenu.querySelectorAll('input').forEach(cb => cb.onchange = () => { uiHidden[cb.dataset.id] = !cb.checked; applyUi(); });
  document.getElementById('uiAllOff').onclick = () => setAllUi(true);
  document.getElementById('uiAllOn').onclick = () => setAllUi(false);
}
function setAllUi(hide) {
  uiHidden = hide ? Object.fromEntries([...Object.keys(UI_PANELS), 'notes'].map(k => [k, true])) : {};
  applyUi();
}
for (const id of Object.keys(UI_PANELS)) {
  const b = document.createElement('button');
  b.className = 'hidebtn';
  b.title = `Sembunyikan ${UI_PANELS[id].toLowerCase()}`;
  b.textContent = '×';
  b.onclick = ev => { ev.stopPropagation(); uiHidden[id] = true; applyUi(); };
  document.getElementById(id).appendChild(b);
}
document.getElementById('btnUi').onclick = () => uiMenu.classList.toggle('open');
addEventListener('keydown', e => {
  if (e.code !== 'KeyH' || e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  setAllUi(!Object.keys(UI_PANELS).every(k => uiHidden[k]));
});
applyUi();
