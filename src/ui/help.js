// Panneau d'aide : le tableau des raccourcis de saisie.
import { dom } from '../core/state.js';
import { tex } from '../render/math.js';
import { CHEATSHEET } from '../data/cheatsheet.js';

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function initHelp() {
  dom.cheat.innerHTML = CHEATSHEET
    .map(([typed, latex]) => `<tr><td>${escapeHtml(typed)}</td><td>${tex(latex)}</td></tr>`)
    .join('');
  // Sur téléphone, l'aide est repliée au départ
  if (innerWidth <= 600) setHelpVisible(false);
}

export function setHelpVisible(visible) {
  dom.help.hidden = !visible;
  document.getElementById('help-toggle').setAttribute('aria-pressed', String(visible));
}

export function toggleHelp() {
  setHelpVisible(dom.help.hidden);
}
