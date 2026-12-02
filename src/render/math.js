// Mise en forme des formules avec KaTeX, avec un cache pour ne jamais recalculer une ligne déjà vue.
import katex from 'katex';
import 'katex/dist/katex.min.css';

const OPTIONS = {
  throwOnError: false,
  strict: 'ignore',
  // Seule commande « HTML » autorisée : celle qui dessine le curseur et les cases vides
  trust: ctx => ctx.command === '\\htmlClass',
  output: 'html',
};

const CACHE_MAX = 800;
const cache = new Map();

/** LaTeX → HTML, sans cache. */
export function tex(latex) {
  return katex.renderToString('\\displaystyle ' + latex, OPTIONS);
}

/** LaTeX → HTML, avec cache. */
export function texCached(latex) {
  let html = cache.get(latex);
  if (html === undefined) {
    html = latex.trim() ? tex(latex) : '';
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(latex, html);
  }
  return html;
}
