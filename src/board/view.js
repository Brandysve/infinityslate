// Déplacement et zoom du tableau infini.
import { dom, state, DEFAULT_VIEW } from '../core/state.js';
import { save } from '../core/storage.js';
import { placeTa } from './editor.js';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 4;
const MARGIN = { x: 40, y: 70 };

export function applyView() {
  const { x, y, z } = state.view;
  dom.world.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
  dom.board.style.backgroundPosition = `${x}px ${y}px`;
  dom.board.style.backgroundSize = `${24 * z}px ${24 * z}px`;
  dom.zoomLevel.textContent = Math.round(z * 100) + ' %';
  placeTa();
}

/** Coordonnées écran → coordonnées du tableau. */
export function toWorld(cx, cy) {
  const { x, y, z } = state.view;
  return { x: (cx - x) / z, y: (cy - y) / z };
}

/** Zoome d'un facteur f autour d'un point de l'écran. */
export function zoomAt(f, cx, cy) {
  const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, state.view.z * f));
  const w = toWorld(cx, cy);
  state.view = { z, x: cx - w.x * z, y: cy - w.y * z };
  applyView();
  save();
}

export function panBy(dx, dy) {
  state.view.x += dx;
  state.view.y += dy;
  applyView();
  save();
}

/** Ramène le premier bloc en haut à gauche de l'écran. */
export function recenter() {
  if (!state.blocks.length) {
    state.view = { ...DEFAULT_VIEW };
  } else {
    const minX = Math.min(...state.blocks.map(b => b.x));
    const minY = Math.min(...state.blocks.map(b => b.y));
    state.view.x = MARGIN.x - minX * state.view.z;
    state.view.y = MARGIN.y - minY * state.view.z;
  }
  applyView();
  save();
}
