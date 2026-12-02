// État partagé de l'application et références aux éléments de la page.

export const dom = {
  board: document.getElementById('board'),
  world: document.getElementById('world'),
  ta: document.getElementById('ta'),
  help: document.getElementById('help'),
  cheat: document.getElementById('cheat'),
  zoomLevel: document.getElementById('zoom-level'),
  toast: document.getElementById('toast'),
};

export const DEFAULT_VIEW = { x: 40, y: 70, z: 1 };

export const state = {
  /** Décalage et zoom du tableau */
  view: { ...DEFAULT_VIEW },
  /** Blocs de formules : { x, y, src, el } */
  blocks: [],
  /** Bloc en cours d'édition */
  active: null,
  /** Dernier bloc édité (pour « Copier en LaTeX ») */
  last: null,
  /** Blocs sélectionnés */
  sel: new Set(),
  /** Barre d'espace maintenue (pour se déplacer) */
  spaceHeld: false,
};
