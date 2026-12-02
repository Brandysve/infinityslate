// Export du tableau en image JPG ou en PDF, comme dans Excalidraw :
// une capture de la zone remplie (ou de la sélection), sans format de page.
//
// Principe : les blocs sont recopiés dans une image SVG (<foreignObject>), avec les feuilles de style
// de la page et les polices KaTeX intégrées (une image SVG ne peut rien télécharger elle-même),
// puis cette image est dessinée dans un <canvas> à haute résolution.
import { state } from '../core/state.js';
import { toLatexLines } from '../core/parser.js';
import { tex } from '../render/math.js';
import { jpegToPdf } from '../core/pdf.js';

const MARGIN = 32;          // marge autour du contenu, en px du tableau
const MAX_SCALE = 3;        // netteté : jusqu'à 3 pixels d'image par px du tableau
const MAX_PIXELS = 16e6;    // au-delà, certains navigateurs (Safari) refusent le canvas
const MAX_SIDE = 16384;
const JPEG_QUALITY = 0.92;
const PX_TO_PT = 72 / 96;   // 96 px = 72 pt = 1 pouce

// L'export est toujours en clair (fond blanc, encre noire), pour l'impression et le partage
const LOOK = '--ink:#14161a;--mute:#5d6670;--line:transparent;--sel:transparent;'
  + 'background:#ffffff;color:#14161a;font:15px/1.5 system-ui,sans-serif;';

/** Blocs à exporter : la sélection s'il y en a une, sinon tout le tableau (sans les blocs vides). */
export function exportScope() {
  const picked = state.sel.size ? [...state.sel] : state.blocks;
  return { blocks: picked.filter(b => b.src.trim()), selection: state.sel.size > 0 };
}

// ---------- Feuilles de style et polices ----------

let cssPromise = null;

/** CSS de la page, avec les polices KaTeX intégrées. Calculé une seule fois. */
function pageCss() {
  cssPromise ??= collectCss().catch(err => { cssPromise = null; throw err; });
  return cssPromise;
}

async function collectCss() {
  const out = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; } // feuille d'un autre site (Google Fonts) : inutile ici
    const base = sheet.href || location.href;
    for (const rule of rules) {
      if (rule instanceof CSSFontFaceRule) {
        if (rule.style.getPropertyValue('font-family').includes('KaTeX')) out.push(embedFont(rule, base));
      } else if (!(rule instanceof CSSImportRule)) {
        out.push(rule.cssText);
      }
    }
  }
  return (await Promise.all(out)).join('\n');
}

async function embedFont(rule, base) {
  // Les petites polices sont déjà intégrées au CSS par Vite (data:), les autres sont des fichiers à télécharger
  const m = /url\(\s*["']?([^"')]+)["']?\s*\)\s*format\(\s*["']woff2["']\s*\)/.exec(rule.cssText);
  if (!m) return '';
  let data = m[1];
  if (!data.startsWith('data:')) {
    const res = await fetch(new URL(data, base));
    if (!res.ok) throw new Error(`Police introuvable : ${data}`);
    data = await blobToDataUrl(await res.blob());
  }
  const s = rule.style;
  return `@font-face{font-family:${s.getPropertyValue('font-family')};`
    + `font-style:${s.getPropertyValue('font-style') || 'normal'};`
    + `font-weight:${s.getPropertyValue('font-weight') || 'normal'};`
    + `src:url(${data}) format("woff2")}`;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

// ---------- Mise en page et capture ----------

/**
 * Recopie les blocs (sans curseur ni cadre de sélection) dans un conteneur caché,
 * mesure la zone remplie et recale les blocs dans cette zone.
 */
function layout(blocks) {
  const node = document.createElement('div');
  node.style.cssText = LOOK + 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;';
  const copies = blocks.map(b => {
    const el = document.createElement('div');
    el.className = 'blk';
    el.style.cssText = `left:${b.x}px;top:${b.y}px;`;
    el.innerHTML = toLatexLines(b.src, null)
      .map(l => `<div class="ln">${l.trim() ? tex(l) : ''}</div>`)
      .join('');
    node.appendChild(el);
    return { el, x: b.x, y: b.y };
  });
  document.body.appendChild(node);

  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of copies) {
    x0 = Math.min(x0, c.x);
    y0 = Math.min(y0, c.y);
    x1 = Math.max(x1, c.x + c.el.offsetWidth);
    y1 = Math.max(y1, c.y + c.el.offsetHeight);
  }
  node.remove();

  for (const c of copies) {
    c.el.style.left = c.x - x0 + MARGIN + 'px';
    c.el.style.top = c.y - y0 + MARGIN + 'px';
  }
  const width = Math.ceil(x1 - x0 + 2 * MARGIN);
  const height = Math.ceil(y1 - y0 + 2 * MARGIN);
  node.style.cssText = LOOK + `position:relative;width:${width}px;height:${height}px;overflow:hidden;`;
  return { node, width, height };
}

async function renderCanvas(blocks) {
  const css = await pageCss();
  const { node, width, height } = layout(blocks);
  const style = document.createElement('style');
  style.textContent = css;
  node.prepend(style);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`
    + `<foreignObject x="0" y="0" width="100%" height="100%">`
    + new XMLSerializer().serializeToString(node)
    + '</foreignObject></svg>';
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();

  const scale = Math.min(MAX_SCALE, Math.sqrt(MAX_PIXELS / (width * height)), MAX_SIDE / width, MAX_SIDE / height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, width, height };
}

const toJpeg = canvas => new Promise((resolve, reject) =>
  canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Image trop grande'))), 'image/jpeg', JPEG_QUALITY));

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function fileName(ext) {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `infinityslate-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    + `-${p(d.getHours())}h${p(d.getMinutes())}.${ext}`;
}

/** Exporte les blocs donnés en 'jpg' ou en 'pdf' et lance le téléchargement. */
export async function exportBoard(blocks, format) {
  const { canvas, width, height } = await renderCanvas(blocks);
  const jpeg = await toJpeg(canvas);
  if (format === 'pdf') {
    const bytes = new Uint8Array(await jpeg.arrayBuffer());
    const pdf = jpegToPdf(bytes, canvas.width, canvas.height, width * PX_TO_PT, height * PX_TO_PT);
    download(new Blob([pdf], { type: 'application/pdf' }), fileName('pdf'));
  } else {
    download(jpeg, fileName('jpg'));
  }
}
