// Enregistrement du tableau dans le navigateur (localStorage).
import { state } from './state.js';

const KEY = 'infinityslate-v1';
const DELAY_MS = 600;
let timer;

/** Enregistre le tableau peu après la dernière modification. */
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const blocks = state.blocks
      .filter(b => b.src.trim())
      .map(({ x, y, src }) => ({ x, y, src }));
    try {
      localStorage.setItem(KEY, JSON.stringify({ view: state.view, blocks }));
    } catch {
      // Stockage indisponible (navigation privée, quota) : on continue sans enregistrer
    }
  }, DELAY_MS);
}

/** Renvoie le tableau enregistré, ou null s'il n'y en a pas. */
export function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null');
    return data && Array.isArray(data.blocks) ? data : null;
  } catch {
    return null;
  }
}
