// Tests du PDF d'export : `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jpegToPdf } from '../src/core/pdf.js';

// Octets quelconques à la place d'un vrai JPEG : le PDF les recopie tels quels
const fakeJpeg = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xff, 0xfe, 0x0a, 0xff, 0xd9]);
const pdf = jpegToPdf(fakeJpeg, 900, 600, 225, 150);
const text = Buffer.from(pdf).toString('latin1');

test('le PDF a une page à la taille du contenu', () => {
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.endsWith('%%EOF\n'));
  assert.match(text, /\/MediaBox \[0 0 225 150\]/);
  assert.match(text, /\/Width 900 \/Height 600/);
  assert.match(text, /q 225 0 0 150 0 0 cm \/Im0 Do Q/);
});

test('la table des objets pointe au bon endroit', () => {
  const xrefAt = Number(/startxref\n(\d+)/.exec(text)[1]);
  assert.ok(text.startsWith('xref\n', xrefAt));
  const offsets = [...text.slice(xrefAt).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => Number(m[1]));
  assert.equal(offsets.length, 6);
  offsets.forEach((o, i) => assert.ok(text.startsWith(`${i + 1} 0 obj\n`, o), `objet ${i + 1}`));
});

test("l'image JPEG est recopiée intacte, avec la bonne longueur", () => {
  const start = text.indexOf('stream\n', text.indexOf('/Subtype /Image')) + 'stream\n'.length;
  assert.deepEqual(pdf.slice(start, start + fakeJpeg.length), fakeJpeg);
  assert.match(text, new RegExp(`/Length ${fakeJpeg.length} >>`));
});
