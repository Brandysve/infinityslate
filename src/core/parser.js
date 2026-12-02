// Traduit la saisie « à la calculatrice » en LaTeX, ligne par ligne, avec un curseur optionnel.
// Aucune dépendance au navigateur : ce module se teste directement avec Node.
const C = '\u0001';
const CARET = '\\htmlClass{mc}{\\vert}';
const PH = '\\htmlClass{ph}{\\square}';

const NORM = { '²': '^2', '³': '^3', 'â': '^a', 'ê': '^e', 'î': '^i', 'ô': '^o', 'û': '^u',
  '×': '*', '·': '*', '÷': ':', '√': 'V', '−': '-', '≤': '<=', '≥': '>=', '±': '+-', '≠': '<>', '≡': '-=' };

const OPS = [['<=>', '\\Leftrightarrow'], ['=>', '\\Rightarrow'], ['->', '\\to'], ['<=', '\\leq'],
  ['>=', '\\geq'], ['<>', '\\neq'], ['+-', '\\pm'], ['-+', '\\mp'], ['~=', '\\approx'],
  // Congruence (modulo) : seulement « -= », car « =- » casserait « x=-3 »
  ['-=', '\\equiv'],
  ['+', '+'], ['-', '-'], ['*', '\\cdot'], ['=', '='], ['<', '<'], ['>', '>'],
  [':', '\\mathbin{:}'], [';', ';\\,'], [',', ',\\,']];

const KNOWN = { pi: '\\pi', alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma', delta: '\\delta',
  Delta: '\\Delta', theta: '\\theta', lambda: '\\lambda', mu: '\\mu', sigma: '\\sigma',
  Sigma: '\\Sigma', omega: '\\omega', phi: '\\varphi', epsilon: '\\varepsilon', rho: '\\rho',
  tau: '\\tau', inf: '\\infty', infini: '\\infty', R: '\\mathbb{R}', N: '\\mathbb{N}', Z: '\\mathbb{Z}', Q: '\\mathbb{Q}' };
const FUNCS = ['sin', 'cos', 'tan', 'cot', 'ln', 'log', 'exp', 'lim', 'min', 'max', 'pgcd', 'ppcm'];

function norm(s) {
  let out = '', q = false;
  for (const ch of s) {
    if (ch === '"') { q = !q; out += ch; continue; }
    out += (!q && NORM[ch]) ? NORM[ch] : ch;
  }
  return out;
}

function escMath(ch) {
  if (ch === '\\') return '\\backslash ';
  if (ch === '~') return '\\sim ';
  if ('#$&'.includes(ch)) return '\\' + ch;
  return ch;
}
function escText(s) {
  return s.replace(/[\\{}$&%#_^~]/g, c => ({ '\\': '\\textbackslash{}', '^': '\\textasciicircum{}', '~': '\\textasciitilde{}' }[c] || '\\' + c));
}
function textLatex(v) { return '\\;' + v.split(C).map(x => `\\text{${escText(x)}}`).join(CARET) + '\\;'; }

function wordLatex(w) {
  if (KNOWN[w]) return KNOWN[w] + ' ';
  for (const f of FUNCS) {
    if (w === f) return `\\operatorname{${f}}`;
    if (w.startsWith(f) && w.length - f.length <= 2) return `\\operatorname{${f}}` + w.slice(f.length).split('').join(' ') + ' ';
  }
  if (w.length >= 3) return `\\text{ ${escText(w)} }`;
  return w.split('').join(' ') + ' ';
}

function tokenize(s) {
  const t = [];
  let i = 0;
  const nextReal = j => { while (s[j] === C) j++; return s[j] || ''; };
  const isRootV = j => s[j] === 'V' && (nextReal(j + 1) === '(' || nextReal(j + 1) === '^');
  const isSum = j => s[j] === 'E' && nextReal(j + 1) === '(';
  while (i < s.length) {
    const ch = s[i];
    if (ch === C) { t.push({ k: 'caret' }); i++; continue; }
    if (ch === ' ' || ch === '\t') {
      let j = i; while (s[j] === ' ' || s[j] === '\t') j++;
      t.push({ k: j - i >= 2 ? 'sp2' : 'sp' }); i = j; continue;
    }
    if (ch === '"') {
      let j = i + 1, txt = '';
      while (j < s.length && s[j] !== '"') { txt += s[j]; j++; }
      t.push({ k: 'text', v: txt }); i = j + 1; continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i, v = '';
      while (j < s.length && (/[0-9]/.test(s[j]) || ((s[j] === ',' || s[j] === '.') && /[0-9]/.test(s[j + 1] || '')))) { v += s[j]; j++; }
      t.push({ k: 'num', v }); i = j; continue;
    }
    if (/\p{L}/u.test(ch)) {
      if (isRootV(i)) { t.push({ k: 'root' }); i++; continue; }
      if (isSum(i)) { t.push({ k: 'sum' }); i++; continue; }
      let j = i, v = '';
      while (j < s.length && /\p{L}/u.test(s[j]) && !isRootV(j) && !isSum(j)) { v += s[j]; j++; }
      t.push({ k: 'word', v }); i = j; continue;
    }
    const m = OPS.find(([o]) => s.startsWith(o, i));
    if (m) { t.push({ k: 'op', v: m[1] }); i += m[0].length; continue; }
    if ('()[]{}^_/!\''.includes(ch)) { t.push({ k: ch }); i++; continue; }
    if (ch === '|') { t.push({ k: '|' }); i++; continue; }
    if (ch === '%') { t.push({ k: 'sym', v: '\\%' }); i++; continue; }
    t.push({ k: 'sym', v: escMath(ch) }); i++;
  }
  return t;
}

function runLatex(run) {
  const real = run.filter(x => !x.c);
  if (real.length === 0) return run.map(x => x.l).join('') + PH;
  if (real.length === 1 && real[0].g != null) {
    return run.map(x => x === real[0] ? (x.g || PH) : x.l).join(' ');
  }
  return run.map(x => x.l).join(' ');
}

function finish(pcs) {
  let i;
  while ((i = pcs.findIndex(x => x.sl)) !== -1) {
    let a = i; while (a > 0 && !pcs[a - 1].op && !pcs[a - 1].sl) a--;
    let b = i + 1; while (b < pcs.length && !pcs[b].op && !pcs[b].sl) b++;
    const num = runLatex(pcs.slice(a, i)), den = runLatex(pcs.slice(i + 1, b));
    pcs.splice(a, b - a, { l: `\\frac{${num}}{${den}}` });
  }
  return pcs.map(x => x.l).join(' ');
}

const REL = new Set(['=', '<', '>', '\\leq', '\\geq', '\\neq', '\\Rightarrow', '\\Leftrightarrow', '\\to', '\\approx', ',\\,', ';\\,', '\\mathbin{:}']);
const expStop = tk => tk.k === 'sp' || tk.k === 'sp2' || tk.k === ')' || tk.k === ']' || tk.k === '}' || tk.k === '|' || tk.k === 'text' || (tk.k === 'op' && REL.has(tk.v));
const hasReal = pcs => pcs.some(x => !x.c);

function parseLine(tokens) {
  let p = 0;
  const CLOSE = { '(': ')', '[': ']', '{': '}' };

  function lastOperand(pcs) {
    for (let j = pcs.length - 1; j >= 0; j--) {
      if (pcs[j].c) continue;
      if (!pcs[j].op && !pcs[j].sl) return pcs[j];
      break;
    }
    const e = { l: '{}' }; pcs.push(e); return e;
  }
  function carets() { let s = ''; while (tokens[p] && tokens[p].k === 'caret') { s += CARET; p++; } return s; }
  const fin = pcs => finish(pcs) + (hasReal(pcs) ? '' : PH);

  // Exposant / indice : un nombre ou un groupe seul ; sinon tout jusqu'à l'espace suivant
  function scriptArg(forRoot) {
    const pre = carets();
    let sign = '';
    if (tokens[p] && tokens[p].k === 'op' && (tokens[p].v === '-' || tokens[p].v === '+')) { sign = tokens[p].v; p++; }
    const mid = sign ? carets() : '';
    const tk = tokens[p];
    const stop = forRoot ? (t => expStop(t) || t.k === '(') : expStop;
    if (!tk || stop(tk)) return pre + sign + mid + PH;
    if (tk.k === 'num') {
      // Exposant chiffré : s'arrête seul, sauf si on tape / (fraction dans l'exposant)
      const pcs = [atom()];
      for (;;) {
        const c = carets(); if (c) pcs.push({ c: 1, l: c });
        if (!tokens[p] || tokens[p].k !== '/') break;
        p++; pcs.push({ sl: 1 });
        const c2 = carets(); if (c2) pcs.push({ c: 1, l: c2 });
        const a = atom(); if (a) pcs.push(a); else break;
      }
      return pre + sign + mid + finish(pcs);
    }
    if (['(', '[', '{', '|'].includes(tk.k)) {
      const a = atom();
      return pre + sign + mid + (a.g != null ? (a.g || PH) : a.l);
    }
    return pre + sign + mid + fin(seq(null, stop));
  }

  function group() {
    const o = tokens[p].k; p++;
    const cl = CLOSE[o];
    const A = seq(cl, o === '(' ? (t => t.k === 'sp2') : null);
    if (o === '(' && tokens[p] && tokens[p].k === 'sp2') {
      p++;
      const B = seq(cl);
      if (tokens[p] && tokens[p].k === cl) p++;
      return { l: `\\binom{${fin(B)}}{${fin(A)}}` }; // (k  n) = k parmi n
    }
    const inner = finish(A);
    if (tokens[p] && tokens[p].k === cl) p++;
    if (o === '{') return { l: `{${inner}}`, g: inner };
    const L = o === '(' ? '\\left(' : '\\left[', R = o === '(' ? '\\right)' : '\\right]';
    return { l: `${L}${inner || '\\,'}${R}`, g: inner };
  }

  function root() {
    p++;
    let idx = null;
    if (tokens[p] && tokens[p].k === '^') { p++; idx = scriptArg(true); }
    let pre = '';
    while (tokens[p] && (tokens[p].k === 'caret' || tokens[p].k === 'sp')) { if (tokens[p].k === 'caret') pre += CARET; p++; }
    if (tokens[p] && tokens[p].k === '(') {
      const g = group();
      const inner = g.g != null ? (g.g || PH) : g.l;
      return { l: pre + (idx != null ? `\\sqrt[${idx}]{${inner}}` : `\\sqrt{${inner}}`) };
    }
    return { l: (idx != null ? `{V}^{${idx}}` : 'V') + pre };
  }

  function lowerLatex(low) {
    if (low.some(t => t.k === 'op' && t.v === '=')) return parseLine(low) || PH;
    const i = low.findIndex(t => t.k !== 'caret' && t.k !== 'sp' && t.k !== 'sp2');
    if (i < 0 || low[i].k !== 'word') return parseLine(low) || PH;
    const w = low[i].v, rest = low.slice(i + 1);
    const mod = [...low.slice(0, i), { k: 'word', v: w[0] }, { k: 'op', v: '=' }];
    if (w.length > 1) mod.push({ k: 'word', v: w.slice(1) });
    mod.push(...rest);
    if (w.length === 1 && !rest.some(t => t.k !== 'caret' && t.k !== 'sp')) mod.push({ k: 'sym', v: PH });
    return parseLine(mod);
  }

  // E(k0;n) : somme de k = 0 à n
  function sum() {
    p++;
    let depth = 0, j = p, semi = -1;
    for (; j < tokens.length; j++) {
      const k = tokens[j].k;
      if (k === '(' || k === '[' || k === '{') depth++;
      else if (k === ')' || k === ']' || k === '}') { depth--; if (depth === 0) break; }
      else if (depth === 1 && semi < 0 && k === 'op' && tokens[j].v === ';\\,') semi = j;
    }
    if (semi < 0) { const g = group(); return { l: 'E' + g.l }; }
    const low = tokens.slice(p + 1, semi), up = tokens.slice(semi + 1, j);
    p = j < tokens.length ? j + 1 : j;
    const upL = parseLine(up);
    return { l: `\\sum_{${lowerLatex(low)}}^{${up.some(t => t.k !== 'caret' && t.k !== 'sp') ? upL : upL + PH}}`, op: 1 }; // la somme ne fait pas partie d'une fraction qui la suit
  }

  function atom() {
    const tk = tokens[p];
    if (!tk) return null;
    switch (tk.k) {
      case 'num': p++; return { l: tk.v.replace(/,/g, '{,}') };
      case 'word': p++; return { l: wordLatex(tk.v) };
      case 'sym': p++; return { l: tk.v };
      case 'text': p++; return { l: textLatex(tk.v) };
      case '(': case '[': case '{': return group();
      case 'root': return root();
      case 'sum': return sum();
      case '|': {
        p++;
        const inner = finish(seq('|'));
        if (tokens[p] && tokens[p].k === '|') p++;
        return { l: `\\left|${inner || '\\,'}\\right|` };
      }
    }
    return null;
  }

  function seq(close, stop) {
    const pcs = [];
    while (p < tokens.length) {
      const tk = tokens[p];
      if (close && tk.k === close) break;
      if (stop && stop(tk)) break;
      if (tk.k === 'sp' || tk.k === 'sp2') { p++; continue; }
      if (tk.k === ')' || tk.k === ']' || tk.k === '}') { p++; pcs.push({ l: tk.k === '}' ? '\\}' : tk.k }); continue; }
      if (tk.k === 'caret') { p++; pcs.push({ c: 1, l: CARET }); continue; }
      if (tk.k === 'op') { p++; pcs.push({ op: 1, l: tk.v }); continue; }
      if (tk.k === '/') { p++; pcs.push({ sl: 1 }); continue; }
      if (tk.k === '^' || tk.k === '_') {
        p++;
        const arg = scriptArg(false);
        const base = lastOperand(pcs);
        base.l = `{${base.l}}${tk.k}{${arg}}`; base.g = null; continue;
      }
      if (tk.k === '!' || tk.k === "'") {
        p++;
        const base = lastOperand(pcs);
        base.l = `{${base.l}}` + (tk.k === '!' ? '!' : "'"); base.g = null; continue;
      }
      const isText = tk.k === 'text';
      const a = atom();
      if (a) { if (isText) a.op = 1; pcs.push(a); } else p++;
    }
    return pcs;
  }

  return finish(seq(null));
}

function toLatexLines(src, caret) {
  const s = caret == null ? src : src.slice(0, caret) + C + src.slice(caret);
  return s.split('\n').map(line => parseLine(tokenize(norm(line))));
}

export { toLatexLines };
