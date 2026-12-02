// Fabrique un PDF d'une seule page contenant une image JPEG, à la taille exacte de l'image
// (pas de format A4 : la page épouse le contenu). Pur, sans DOM : testable avec Node.

const enc = new TextEncoder();
const num = n => String(Math.round(n * 100) / 100);

/**
 * @param {Uint8Array} jpeg  octets du fichier JPEG
 * @param {number} pxW, pxH  taille de l'image en pixels
 * @param {number} ptW, ptH  taille de la page en points (1 pt = 1/72 de pouce)
 * @returns {Uint8Array}     octets du fichier PDF
 */
export function jpegToPdf(jpeg, pxW, pxH, ptW, ptH) {
  const parts = [];
  const offsets = [];
  let length = 0;
  const push = data => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const obj = (n, ...body) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push('\nendobj\n');
  };

  const w = num(ptW), h = num(ptH);
  const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;

  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>`);
  obj(4, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  obj(5,
    `<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB`
    + ` /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream');
  obj(6, '<< /Producer (InfinitySlate) >>');

  const xref = length;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`
    + offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
