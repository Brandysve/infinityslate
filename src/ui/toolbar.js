// Barre d'outils du bas.
import { state } from '../core/state.js';
import { save } from '../core/storage.js';
import { toLatexLines } from '../core/parser.js';
import { zoomAt, recenter } from '../board/view.js';
import { removeBlock } from '../board/blocks.js';
import { toggleHelp } from './help.js';
import { toast } from './toast.js';
import { initExportMenu } from './export-menu.js';

const $ = id => document.getElementById(id);
const ZOOM_STEP = 1.2;
const CONFIRM_MS = 3000;

const zoomCenter = f => zoomAt(f, innerWidth / 2, innerHeight / 2);

async function copyLatex() {
  const b = state.active || state.last;
  if (!b) { toast('Clique d’abord sur un bloc'); return; }
  const latex = toLatexLines(b.src, null).join(' \\\\\n');
  try {
    await navigator.clipboard.writeText(latex);
    toast('LaTeX copié');
  } catch {
    toast('Copie refusée par le navigateur');
  }
}

// « Tout effacer » demande une confirmation par un second clic
function initClearAll() {
  const btn = $('clear-all');
  let timer;
  const disarm = () => { btn.classList.remove('arm'); btn.textContent = 'Tout effacer'; };
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('arm')) {
      btn.classList.add('arm');
      btn.textContent = 'Confirmer ?';
      timer = setTimeout(disarm, CONFIRM_MS);
      return;
    }
    clearTimeout(timer);
    disarm();
    state.active = null;
    [...state.blocks].forEach(removeBlock);
    save();
  });
}

export function initToolbar() {
  $('zoom-in').addEventListener('click', () => zoomCenter(ZOOM_STEP));
  $('zoom-out').addEventListener('click', () => zoomCenter(1 / ZOOM_STEP));
  $('zoom-level').addEventListener('click', () => zoomCenter(1 / state.view.z));
  $('recenter').addEventListener('click', recenter);
  $('help-toggle').addEventListener('click', toggleHelp);
  // Empêche le bouton de voler le focus, pour copier le bloc en cours d'édition
  $('copy-latex').addEventListener('mousedown', e => e.preventDefault());
  $('copy-latex').addEventListener('click', copyLatex);
  initClearAll();
  initExportMenu();
}
