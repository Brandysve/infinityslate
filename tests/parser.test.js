// Tests du parseur : `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { toLatexLines } from '../src/core/parser.js';

const latex = (src, caret) => toLatexLines(src, caret)[0].replace(/\s+/g, ' ').trim();
const renders = l => katex.renderToString('\\displaystyle ' + l, {
  throwOnError: true, strict: 'ignore', trust: c => c.command === '\\htmlClass',
});

test('fraction avec parenthèses retirées et racine', () => {
  const l = latex('(a^2 + b^2) / V(5!)');
  assert.match(l, /^\\frac\{/);
  assert.match(l, /\\sqrt\{\{5\}!\}/);
  assert.doesNotMatch(l, /\\left\(/);
});

test("l'espace fait sortir de l'exposant", () => {
  assert.match(latex('a^n-k * b^k'), /\{a \}\^\{n - k \}/);
});

test("un exposant chiffré s'arrête seul, sauf avec /", () => {
  assert.match(latex('x^2-5x'), /\{x \}\^\{2\} -/);
  assert.match(latex('x^1/2'), /\^\{\\frac\{1\}\{2\}\}/);
  assert.match(latex('x^2 /3'), /^\\frac\{\{x \}\^\{2\}\}\{3\}$/);
});

test('racine n-ième', () => {
  assert.match(latex('V^3(27)'), /\\sqrt\[3\]\{27\}/);
});

test('somme et coefficient binomial (k  n = k parmi n)', () => {
  const l = latex('E(k0;n) (k  n)');
  assert.match(l, /\\sum_\{k = 0\}\^\{n \}/);
  assert.match(l, /\\binom\{n \}\{k \}/);
});

test('une fraction après une somme ne contient pas la somme', () => {
  assert.match(latex('E(k1;inf) 1/k^2'), /^\\sum.*\\frac\{1\}/);
});

test('racines imbriquées (Cardano)', () => {
  const l = latex('V^3(-q/2 + V(q^2 /4 + p^3 /27))');
  assert.match(l, /^\\sqrt\[3\]\{.*\\sqrt\{.*\}\}$/);
});

test('AZERTY : touche morte ^ suivie d’une voyelle', () => {
  assert.equal(latex('aê'), latex('a^e'));
});

test('congruence : -= donne ≡, mais =- reste « égal moins »', () => {
  assert.match(latex('17 -= 2 mod 5'), /^17 \\equiv 2 \\text\{ mod \} 5$/);
  assert.equal(latex('a ≡ b'), latex('a -= b'));
  assert.match(latex('x=-3'), /^x = - 3$/);
  assert.doesNotMatch(latex('x=-3'), /equiv/);
});

test('toutes les saisies partielles se mettent en forme sans erreur', () => {
  const inputs = ['17 -= 2 mod 5', 'a^','a/', '/', '^2', 'V(', 'V^', 'E(k', 'E(k0;', '(3  ', '"texte', 'a) b] }', '\\ # ~', '|x - 1| / 2'];
  for (const s of inputs) {
    for (let c = 0; c <= s.length; c++) {
      for (const l of toLatexLines(s, c)) assert.doesNotThrow(() => renders(l), `${s} @${c}`);
    }
  }
});
