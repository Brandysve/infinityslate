// Souris et doigt, comme dans Excalidraw :
// - clic dans un bloc : curseur à cet endroit ; Maj + clic : ajoute ou retire de la sélection
// - glisser un bloc : le déplace (avec toute la sélection)
// - glisser le fond : rectangle de sélection
// - clic milieu, espace + glisser, ou doigt sur le fond : déplace le tableau
// - molette : déplace ; Ctrl + molette : zoome
import { dom, state } from '../core/state.js';
import { save } from '../core/storage.js';
import { applyView, toWorld, zoomAt, panBy } from './view.js';
import { place, makeBlock, blockFromElement, markSelection, clearSelection } from './blocks.js';
import { edit, commit, placeTa, caretFromPoint } from './editor.js';

const DRAG_THRESHOLD = 5;
const { board, ta } = dom;
let ptr = null;

const marquee = document.createElement('div');
marquee.id = 'marq';
board.appendChild(marquee);

function onDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  e.preventDefault();
  const b = blockFromElement(e.target);
  let kind = b ? 'block' : 'marquee';
  if (e.button === 1 || state.spaceHeld || (e.pointerType === 'touch' && !b)) kind = 'pan';

  ptr = {
    id: e.pointerId,
    sx: e.clientX,
    sy: e.clientY,
    moved: false,
    b,
    kind,
    shift: e.shiftKey,
    view: { ...state.view },
    base: new Set(e.shiftKey ? state.sel : []),
  };
  if (kind === 'block') {
    const group = state.sel.has(b) ? [...state.sel] : [b];
    ptr.group = group.map(g => ({ g, x: g.x, y: g.y }));
  }
  board.setPointerCapture(e.pointerId);
}

function onMove(e) {
  if (!ptr || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.sx;
  const dy = e.clientY - ptr.sy;
  if (!ptr.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
  if (!ptr.moved && ptr.kind === 'marquee') { commit(); ta.blur(); }
  ptr.moved = true;

  if (ptr.kind === 'block') {
    for (const o of ptr.group) {
      o.g.x = o.x + dx / state.view.z;
      o.g.y = o.y + dy / state.view.z;
      o.g.el.classList.add('drag');
      place(o.g);
    }
    placeTa();
  } else if (ptr.kind === 'pan') {
    board.classList.add('pan');
    state.view.x = ptr.view.x + dx;
    state.view.y = ptr.view.y + dy;
    applyView();
  } else {
    const L = Math.min(ptr.sx, e.clientX), T = Math.min(ptr.sy, e.clientY);
    const R = Math.max(ptr.sx, e.clientX), B = Math.max(ptr.sy, e.clientY);
    Object.assign(marquee.style, { display: 'block', left: L + 'px', top: T + 'px', width: R - L + 'px', height: B - T + 'px' });
    state.sel.clear();
    ptr.base.forEach(x => state.sel.add(x));
    for (const b of state.blocks) {
      const r = b.el.getBoundingClientRect();
      if (r.right > L && r.left < R && r.bottom > T && r.top < B) state.sel.add(b);
    }
    markSelection();
  }
}

function onUp(e) {
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = ptr;
  ptr = null;
  board.classList.remove('pan');
  marquee.style.display = 'none';
  if (p.group) p.group.forEach(o => o.g.el.classList.remove('drag'));

  if (p.moved) {
    save();
    if (state.active) ta.focus({ preventScroll: true });
    return;
  }
  if (e.type === 'pointercancel') return;

  // Simple clic sur un bloc
  if (p.b) {
    if (p.shift) {
      if (state.active === p.b) { commit(); ta.blur(); }
      if (state.sel.has(p.b)) state.sel.delete(p.b);
      else state.sel.add(p.b);
      markSelection();
      return;
    }
    edit(p.b, caretFromPoint(p.b, e.clientX, e.clientY));
    return;
  }

  // Simple clic sur le fond : désélectionne, sinon crée un nouveau bloc
  if (state.sel.size) { clearSelection(); return; }
  commit();
  const w = toWorld(e.clientX, e.clientY);
  edit(makeBlock(Math.round(w.x - 10), Math.round(w.y - 22), ''));
}

function onWheel(e) {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
  else panBy(-e.deltaX, -e.deltaY);
}

export function initPointer() {
  board.addEventListener('pointerdown', onDown);
  board.addEventListener('pointermove', onMove);
  board.addEventListener('pointerup', onUp);
  board.addEventListener('pointercancel', onUp);
  board.addEventListener('wheel', onWheel, { passive: false });
}
