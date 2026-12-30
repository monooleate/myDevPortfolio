// The smallest PDF that prints one picture on one whole page.

/** jpeg: its bytes, w × h pixels; page: width and height in mm. Returns the bytes of the PDF. */
export function picturePdf({ jpeg, w, h, page, title, date = new Date() }) {
  const text = new TextEncoder();
  const [pw, ph] = page.map((mm) => ((mm / 25.4) * 72).toFixed(2));
  const name = `<FEFF${[...Array(title.length).keys()].map((i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;
  const day = date.toISOString().replace(/\D/g, '').slice(0, 14);
  const draw = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /I 5 0 R >> >> /Contents 4 0 R >>`],
    [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`],
    [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream'],
    [`<< /Title ${name} /Author (jmeszaros.dev) /CreationDate (D:${day}Z) >>`],
  ];
  const parts = [];
  const starts = [];
  let size = 0;
  const add = (part) => {
    const bytes = typeof part === 'string' ? text.encode(part) : part;
    parts.push(bytes);
    size += bytes.length;
  };
  add('%PDF-1.4\n');
  add(Uint8Array.of(37, 226, 227, 207, 211, 10)); // says that the file is binary
  objects.forEach((object, i) => {
    starts.push(size);
    add(`${i + 1} 0 obj\n`);
    object.forEach(add);
    add('\nendobj\n');
  });
  const table = size;
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${starts.map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}
