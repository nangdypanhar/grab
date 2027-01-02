/** A real, readable PDF. size: pad it to exactly that many bytes. */
export function pdf(label = 'Test proposal', size?: number) {
  const build = (padding: number) => {
    const content = `BT /F1 12 Tf 20 100 Td (${label}) Tj ET`;
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      `<< /Length ${padding} >>\nstream\n${'0'.repeat(padding)}\nendstream`,
    ];
    let body = '%PDF-1.4\n';
    const offsets = objects.map((object, index) => {
      const at = body.length;
      body += `${index + 1} 0 obj\n${object}\nendobj\n`;
      return at;
    });
    const xref = body.length;
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    body += offsets
      .map((at) => `${String(at).padStart(10, '0')} 00000 n \n`)
      .join('');
    body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(body, 'latin1');
  };
  let file = build(0);
  if (!size) return file;
  // Adding padding also lengthens two numbers, so settle it in a few rounds
  let padding = 0;
  for (let round = 0; round < 5 && file.length !== size; round++) {
    padding += size - file.length;
    file = build(padding);
  }
  return file;
}
