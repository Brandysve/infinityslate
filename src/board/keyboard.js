// Raccourcis clavier hors édition :
// Suppr efface la sélection, Ctrl + Z la ramène, Ctrl + A sélectionne tout, Échap désélectionne,
// espace maintenu pour déplacer le tableau.
import { dom, state } from '../core/state.js';
import { save } from '../core/storage.js';
import { makeBlock, removeBlock, markSelection, clearSelection } from './blocks.js';
import { toast } from '../ui/toast.js';

const trash = [];

function onKeyDown(e) {
  if (document.activeElement === dom.ta) return;
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();

  if ((e.key === 'Delete' || e.key === 'Backspace') && state.sel.size) {
    e.preventDefault();
    trash.push([...state.sel].map(({ x, y, src }) => ({ x, y, src })));
    [...state.sel].forEach(removeBlock);
    save();
    toast('Supprimé · Ctrl + Z pour annuler');
  } else if (mod && key === 'z' && trash.length) {
    e.preventDefault();
    clearSelection();
    trash.pop().forEach(d => state.sel.add(makeBlock(d.x, d.y, d.src)));
    markSelection();
    save();
  } else if (mod && key === 'a') {
    e.preventDefault();
    state.blocks.forEach(b => state.sel.add(b));
    markSelection();
  } else if (e.key === 'Escape') {
    clearSelection();
  } else if (e.key === ' ' && !e.repeat) {
    e.preventDefault();
    state.spaceHeld = true;
    dom.board.classList.add('grab');
  }
}

function onKeyUp(e) {
  if (e.key === ' ') {
    state.spaceHeld = false;
    dom.board.classList.remove('grab');
  }
}

export function initKeyboard() {
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
}
