// Création, affichage, suppression et sélection des blocs de formules.
import { dom, state } from '../core/state.js';
import { toLatexLines } from '../core/parser.js';
import { texCached } from '../render/math.js';

export function place(b) {
  b.el.style.left = b.x + 'px';
  b.el.style.top = b.y + 'px';
}

/** Met en forme un bloc, en ne touchant que les lignes qui ont changé. */
export function renderBlock(b) {
  const caret = b === state.active ? dom.ta.selectionEnd : null;
  const lines = toLatexLines(b.src, caret);
  const kids = b.el.children;
  for (let i = 0; i < lines.length; i++) {
    let line = kids[i];
    if (!line) {
      line = document.createElement('div');
      line.className = 'ln';
      b.el.appendChild(line);
    }
    if (line._latex !== lines[i]) {
      line._latex = lines[i];
      line.innerHTML = texCached(lines[i]);
    }
  }
  while (kids.length > lines.length) b.el.lastChild.remove();
}

export function makeBlock(x, y, src) {
  const el = document.createElement('div');
  el.className = 'blk';
  const b = { x, y, src, el };
  el._block = b;
  dom.world.appendChild(el);
  place(b);
  state.blocks.push(b);
  renderBlock(b);
  return b;
}

export function removeBlock(b) {
  b.el.remove();
  state.blocks = state.blocks.filter(x => x !== b);
  state.sel.delete(b);
  if (state.last === b) state.last = null;
}

/** Retrouve le bloc sous un élément de la page. */
export function blockFromElement(target) {
  const el = target.closest('.blk');
  return el ? el._block : null;
}

export function markSelection() {
  for (const b of state.blocks) b.el.classList.toggle('sel', state.sel.has(b));
}

export function clearSelection() {
  state.sel.clear();
  markSelection();
}
