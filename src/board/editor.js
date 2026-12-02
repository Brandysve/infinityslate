// Édition d'un bloc : la zone de saisie invisible, le curseur, les parenthèses automatiques.
import { dom, state } from '../core/state.js';
import { save } from '../core/storage.js';
import { toLatexLines } from '../core/parser.js';
import { texCached } from '../render/math.js';
import { renderBlock, removeBlock, markSelection, clearSelection } from './blocks.js';

const { ta } = dom;

/** Garde la zone de saisie sous le bloc actif (utile pour le clavier des téléphones). */
export function placeTa() {
  if (!state.active) return;
  const r = state.active.el.getBoundingClientRect();
  ta.style.left = Math.max(0, Math.min(innerWidth - 4, r.left)) + 'px';
  ta.style.top = Math.max(0, Math.min(innerHeight - 4, r.bottom)) + 'px';
}

// Une seule mise en forme par image affichée, quel que soit le nombre d'événements
let frame = 0;
export function refresh() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (state.active) {
      renderBlock(state.active);
      placeTa();
    }
  });
}

/** Commence l'édition d'un bloc, avec le curseur à la position donnée (ou à la fin). */
export function edit(b, pos) {
  if (state.active && state.active !== b) commit();
  clearSelection();
  state.active = state.last = b;
  b.el.classList.add('on');
  if (ta.value !== b.src) ta.value = b.src;
  placeTa();
  ta.focus({ preventScroll: true });
  const at = pos == null ? b.src.length : pos;
  ta.setSelectionRange(at, at);
  renderBlock(b);
}

/** Termine l'édition ; un bloc vide est supprimé. */
export function commit() {
  const b = state.active;
  if (!b) return;
  state.active = null;
  b.el.classList.remove('on');
  if (!b.src.trim()) removeBlock(b);
  else renderBlock(b);
  save();
}

/**
 * Position dans le texte tapé la plus proche d'un clic :
 * on essaie chaque position du curseur sur la ligne visée et on garde la plus proche à l'écran.
 */
export function caretFromPoint(b, cx, cy) {
  const kids = [...b.el.children];
  if (!kids.length) return 0;

  const distY = r => (cy < r.top ? r.top - cy : cy > r.bottom ? cy - r.bottom : 0);
  let li = 0;
  let bestY = Infinity;
  kids.forEach((k, i) => {
    const d = distY(k.getBoundingClientRect());
    if (d < bestY) { bestY = d; li = i; }
  });

  const lines = b.src.split('\n');
  let start = 0;
  for (let i = 0; i < li; i++) start += lines[i].length + 1;
  const line = lines[li] || '';
  const el = kids[li];
  const keepHtml = el.innerHTML;
  const keepLatex = el._latex;

  let best = start + line.length;
  let bestD = Infinity;
  for (let k = 0; k <= line.length; k++) {
    el.innerHTML = texCached(toLatexLines(line, k)[0]);
    const caret = el.querySelector('.mc');
    if (!caret) continue;
    const r = caret.getBoundingClientRect();
    const d = Math.abs(cx - (r.left + r.right) / 2) + distY(r) * 1.5;
    if (d < bestD) { bestD = d; best = start + k; }
  }
  el.innerHTML = keepHtml;
  el._latex = keepLatex;
  return best;
}

function typeText(text) {
  // execCommand garde l'historique d'annulation (Ctrl + Z) de la zone de saisie
  if (!document.execCommand('insertText', false, text)) {
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
  }
}

export function initEditor() {
  ta.addEventListener('input', () => {
    if (!state.active) return;
    state.active.src = ta.value;
    refresh();
    save();
  });

  // Parenthèses automatiques : « ( » ajoute « ) », et taper « ) » passe par-dessus celle qui existe
  ta.addEventListener('beforeinput', e => {
    if (e.inputType !== 'insertText' || !state.active) return;
    const a = ta.selectionStart;
    const b = ta.selectionEnd;
    const v = ta.value;
    if (e.data === '(') {
      e.preventDefault();
      const inside = v.slice(a, b);
      typeText('(' + inside + ')');
      const at = a + 1 + inside.length;
      ta.setSelectionRange(at, at);
    } else if (e.data === ')' && a === b && v[a] === ')') {
      e.preventDefault();
      ta.setSelectionRange(a + 1, a + 1);
      refresh();
    }
  });

  ta.addEventListener('keydown', e => {
    const a = ta.selectionStart;
    const v = ta.value;

    // Retour arrière entre « () » : efface les deux
    if (e.key === 'Backspace' && a === ta.selectionEnd && v[a - 1] === '(' && v[a] === ')') {
      e.preventDefault();
      ta.setSelectionRange(a - 1, a + 1);
      if (!document.execCommand('delete')) ta.setRangeText('', a - 1, a + 1, 'end');
      return;
    }

    // Tab : saute après la prochaine « ) » de la ligne
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const nl = v.indexOf('\n', a);
      const end = nl < 0 ? v.length : nl;
      const j = v.indexOf(')', a);
      const to = j >= 0 && j < end ? j + 1 : end;
      ta.setSelectionRange(to, to);
      refresh();
      return;
    }

    // Échap : termine l'édition et sélectionne le bloc
    if (e.key === 'Escape') {
      e.stopPropagation();
      const b = state.active;
      commit();
      ta.blur();
      if (b && state.blocks.includes(b)) {
        state.sel.add(b);
        markSelection();
      }
    }
  });

  document.addEventListener('selectionchange', () => {
    if (document.activeElement === ta) refresh();
  });

  ta.addEventListener('blur', () => {
    setTimeout(() => { if (document.activeElement !== ta) commit(); }, 0);
  });

  addEventListener('resize', placeTa);
}
