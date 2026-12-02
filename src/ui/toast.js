// Petite notification temporaire en bas de l'écran.
import { dom } from '../core/state.js';

const DURATION_MS = 1800;
let timer;

export function toast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => dom.toast.classList.remove('show'), DURATION_MS);
}
