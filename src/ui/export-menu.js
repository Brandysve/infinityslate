// Bouton « Exporter » de la barre d'outils et son petit menu (JPG ou PDF).
import { exportScope, exportBoard } from '../board/export.js';
import { toast } from './toast.js';

const GAP = 8;
const $ = id => document.getElementById(id);

export function initExportMenu() {
  const btn = $('export');
  const menu = $('export-menu');
  const scope = $('export-scope');
  const items = [...menu.querySelectorAll('[data-format]')];
  let busy = false;

  const isOpen = () => !menu.hidden;

  function open() {
    const { blocks, selection } = exportScope();
    if (!blocks.length) { toast(selection ? 'La sélection est vide' : 'Le tableau est vide'); return; }
    scope.textContent = selection
      ? `Sélection : ${blocks.length} bloc${blocks.length > 1 ? 's' : ''}`
      : 'Tout le tableau';
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    // Au-dessus du bouton, sans sortir de l'écran
    const r = btn.getBoundingClientRect();
    const w = menu.offsetWidth;
    menu.style.left = Math.max(GAP, Math.min(innerWidth - w - GAP, r.left + r.width / 2 - w / 2)) + 'px';
    menu.style.bottom = innerHeight - r.top + GAP + 'px';
    items[0].focus();
  }

  function close() {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }

  async function run(format) {
    if (busy) return;
    const { blocks } = exportScope();
    close();
    if (!blocks.length) return;
    busy = true;
    toast('Export en cours…');
    try {
      await exportBoard(blocks, format);
      toast(format === 'pdf' ? 'PDF enregistré' : 'Image enregistrée');
    } catch (err) {
      console.error(err);
      toast('Export impossible dans ce navigateur');
    } finally {
      busy = false;
    }
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  items.forEach(it => it.addEventListener('click', () => run(it.dataset.format)));

  // Fermeture : clic ailleurs, Échap (sans désélectionner les blocs), flèches pour passer d'un choix à l'autre
  document.addEventListener('pointerdown', e => {
    if (isOpen() && !menu.contains(e.target) && !btn.contains(e.target)) close();
  }, true);
  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      btn.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
    }
  }, true);
  addEventListener('resize', close);
}
