// Point d'entrée : charge les styles, branche les modules et restaure le tableau.
import './styles/base.css';
import './styles/board.css';
import './styles/ui.css';

import { state } from './core/state.js';
import { load } from './core/storage.js';
import { makeBlock } from './board/blocks.js';
import { applyView } from './board/view.js';
import { initEditor } from './board/editor.js';
import { initPointer } from './board/pointer.js';
import { initKeyboard } from './board/keyboard.js';
import { initHelp } from './ui/help.js';
import { initToolbar } from './ui/toolbar.js';
import { SAMPLES } from './data/samples.js';

initHelp();
initToolbar();
initEditor();
initPointer();
initKeyboard();

const saved = load();
if (saved) {
  if (saved.view && Number.isFinite(saved.view.z)) state.view = saved.view;
  saved.blocks.forEach(b => makeBlock(Number(b.x) || 0, Number(b.y) || 0, String(b.src || '')));
} else {
  SAMPLES.forEach(s => makeBlock(s.x, s.y, s.src));
}
applyView();
