// Pesan singkat di bawah layar

const toastEl = document.getElementById('toast');
let toastTimer;
export function toast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.style.opacity = 0, 3400);
}
