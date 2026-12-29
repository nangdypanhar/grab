import { createDeflate } from 'node:zlib';

/* A small PDF whose page tree sits behind `megabytes` of compressed spaces */
export async function bomb(megabytes: number) {
  const gap = megabytes * 1024 * 1024;
  const header = `2 ${gap}\n`;
  const zip = createDeflate();
  const chunks: Buffer[] = [];
  zip.on('data', (chunk: Buffer) => chunks.push(chunk));
  const ended = new Promise((done) => zip.on('end', done));
  zip.write(header);
  const spaces = Buffer.alloc(1024 * 1024, ' ');
  for (let i = 0; i < megabytes; i++)
    if (!zip.write(spaces))
      await new Promise((done) => zip.once('drain', done));
  zip.end('<< /Type /Pages /Kids [4 0 R] /Count 1 >>');
  await ended;
  const packed = Buffer.concat(chunks);

  const parts: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (text: string | Buffer) => {
    const part = Buffer.from(text as string, 'latin1');
    parts.push(part);
    length += part.length;
  };
  const object = (id: number, ...body: (string | Buffer)[]) => {
    offsets[id] = length;
    add(`${id} 0 obj\n`);
    body.forEach(add);
    add('\nendobj\n');
  };
  add('%PDF-1.5\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    3,
    `<< /Type /ObjStm /N 1 /First ${header.length} /Filter /FlateDecode /Length ${packed.length} >>\nstream\n`,
    packed,
    '\nendstream',
  );
  object(4, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>');
  /* The cross-reference as a stream: type, offset or container, generation or index */
  const rows = Buffer.alloc(6 * 6);
  const row = (id: number, type: number, value: number) => {
    rows.writeUInt8(type, id * 6);
    rows.writeUInt32BE(value, id * 6 + 1);
  };
  row(1, 1, offsets[1]);
  row(2, 2, 3);
  row(3, 1, offsets[3]);
  row(4, 1, offsets[4]);
  const xref = length;
  row(5, 1, xref);
  object(
    5,
    `<< /Type /XRef /Size 6 /W [1 4 1] /Root 1 0 R /Length ${rows.length} >>\nstream\n`,
    rows,
    '\nendstream',
  );
  add(`startxref\n${xref}\n%%EOF`);
  return Buffer.concat(parts);
}
