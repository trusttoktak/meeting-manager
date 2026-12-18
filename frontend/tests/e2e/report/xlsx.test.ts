import { crc32, inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { workbook, type Cell, type Sheet } from '../../../e2e/report/xlsx';
import { png } from './png';

/** The bytes of a file in a zip of the workbook, stored as they are or packed */
function bytesIn(zip: Buffer, name: string) {
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
    const method = zip.readUInt16LE(at + 8);
    const size = zip.readUInt32LE(at + 18);
    const nameLength = zip.readUInt16LE(at + 26);
    const start = at + 30 + nameLength + zip.readUInt16LE(at + 28);
    if (zip.toString('utf8', at + 30, at + 30 + nameLength) === name) {
      const data = zip.subarray(start, start + size);
      return method === 0 ? Buffer.from(data) : inflateRawSync(data);
    }
    at = start + size;
  }
  throw new Error(`${name} is not in the workbook`);
}

/** The names of the files in a zip of the workbook */
function namesIn(zip: Buffer) {
  const names: string[] = [];
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
    const nameLength = zip.readUInt16LE(at + 26);
    names.push(zip.toString('utf8', at + 30, at + 30 + nameLength));
    at += 30 + nameLength + zip.readUInt16LE(at + 28) + zip.readUInt32LE(at + 18);
  }
  return names;
}

const fileIn = (zip: Buffer, name: string) => bytesIn(zip, name).toString('utf8');

const cellText = (xml: string, ref: string) => new RegExp(`<c r="${ref}"[^>]*><is><t xml:space="preserve">([^<]*)</t>`).exec(xml)?.[1];

/** Excel measures a column in characters of 7 pixels with Calibri 11, a row in points, and a drawing in EMU */
const PX = 9525;
const PT = 12700;
const EXCEL_TALLEST_ROW = 409.5;

const pictureCell = (data: Buffer, description: string): Cell => ({ value: '', picture: { png: data, description } });

const steps = (rows: Sheet['rows']): Sheet => ({
  name: 'Steps',
  columns: [
    { header: 'Step', width: 10 },
    { header: 'Picture', width: 46 },
    { header: 'Result', width: 14 },
  ],
  rows,
});

/** The relationships of a part, by their ID */
function relationsOf(zip: Buffer, part: string) {
  const slash = part.lastIndexOf('/');
  const xml = fileIn(zip, `${part.slice(0, slash)}/_rels/${part.slice(slash + 1)}.rels`);
  return new Map(
    [...xml.matchAll(/<Relationship Id="([^"]+)" Type="([^"]+)" Target="([^"]+)"/g)].map(([, id, type, target]) => [id ?? '', { type: type ?? '', target: target ?? '' }]),
  );
}

/** A path in the zip, from a target that is relative to the folder of a part */
const resolve = (part: string, target: string) => {
  const folders = part.split('/').slice(0, -1);
  for (const piece of target.split('/')) {
    if (piece === '..') folders.pop();
    else folders.push(piece);
  }
  return folders.join('/');
};

/** The drawing of a sheet, found through its relationship as Excel finds it */
function drawingOf(zip: Buffer, sheet: number) {
  const part = `xl/worksheets/sheet${sheet}.xml`;
  const id = /<drawing r:id="([^"]+)"\/>/.exec(fileIn(zip, part))?.[1];
  if (!id) return null;
  const relation = relationsOf(zip, part).get(id);
  expect(relation?.type).toBe('http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing');
  const path = resolve(part, relation?.target ?? '');
  return { path, xml: fileIn(zip, path) };
}

interface Anchor {
  editAs: string;
  col: number;
  colOff: number;
  row: number;
  rowOff: number;
  /** Where the picture ends, in its own cell when it covers nothing else */
  toCol: number;
  toRow: number;
  cx: number;
  cy: number;
  embed: string;
  description: string;
  cropped: boolean;
}

const anchorsOf = (xml: string): Anchor[] =>
  [...xml.matchAll(/<xdr:twoCellAnchor editAs="([^"]+)">([\s\S]*?)<\/xdr:twoCellAnchor>/g)].map(([, editAs = '', body = '']) => {
    const point = (tag: string) => {
      const part = new RegExp(`<xdr:${tag}>([\\s\\S]*?)</xdr:${tag}>`).exec(body)?.[1] ?? '';
      const number = (name: string) => Number(new RegExp(`<xdr:${name}>(\\d+)</xdr:${name}>`).exec(part)?.[1]);
      return { col: number('col'), colOff: number('colOff'), row: number('row'), rowOff: number('rowOff') };
    };
    const from = point('from');
    const to = point('to');
    return {
      editAs,
      ...from,
      toCol: to.col,
      toRow: to.row,
      cx: to.colOff - from.colOff,
      cy: to.rowOff - from.rowOff,
      embed: /r:embed="([^"]+)"/.exec(body)?.[1] ?? '',
      description: /descr="([^"]*)"/.exec(body)?.[1] ?? '',
      cropped: body.includes('srcRect'),
    };
  });

/** The height of a row in points, or undefined when it keeps the height that Excel gives it */
const heightOf = (sheetXml: string, row: number) => {
  const attributes = new RegExp(`<row r="${row}"([^>]*)>`).exec(sheetXml)?.[1] ?? '';
  const ht = /ht="([\d.]+)"/.exec(attributes)?.[1];
  return ht === undefined ? undefined : { points: Number(ht), custom: attributes.includes('customHeight="1"') };
};

describe('workbook', () => {
  it('cuts a text longer than Excel takes in one cell, 32,767 characters, and shows that it was cut', () => {
    const zip = workbook([{ name: 'Layout', columns: [{ header: 'Errors', width: 10 }], rows: [['x'.repeat(40_000)], ['short']] }]);
    const sheet = fileIn(zip, 'xl/worksheets/sheet1.xml');
    const long = cellText(sheet, 'A2');
    expect(long).toHaveLength(32_767);
    expect(long?.endsWith('…')).toBe(true);
    expect(cellText(sheet, 'A3')).toBe('short');
  });

  it('counts the characters of a cell as Excel shows them, not as they are written in the file', () => {
    const zip = workbook([{ name: 'Layout', columns: [{ header: 'Errors', width: 10 }], rows: [['<'.repeat(32_767)]] }]);
    const cell = cellText(fileIn(zip, 'xl/worksheets/sheet1.xml'), 'A2');
    expect(cell).toBe('&lt;'.repeat(32_767));
  });
});

describe('pictures in cells (SPEC 10)', () => {
  const wide = png(1280, 800);
  const tall = png(360, 1450);
  const phone = png(360, 1360);

  it('shows each picture whole inside its own cell, smaller and in its proportions, for a wide and a tall page', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'a'], ['2', pictureCell(tall, 'Step 2'), 'b'], ['3', pictureCell(phone, 'Step 3'), 'c']])]);
    const sheet = fileIn(zip, 'xl/worksheets/sheet1.xml');
    const anchors = anchorsOf(drawingOf(zip, 1)?.xml ?? '');
    const sizes = [
      [1280, 800],
      [360, 1450],
      [360, 1360],
    ];
    expect(anchors).toHaveLength(3);
    anchors.forEach((anchor, i) => {
      const [width = 0, height = 0] = sizes[i] ?? [];
      // In the column of "Picture" and the row of the step: the header is row 0.
      expect(anchor.col).toBe(1);
      expect(anchor.row).toBe(i + 1);
      // Inside the cell, so over no other row or column
      expect([anchor.toCol, anchor.toRow]).toEqual([anchor.col, anchor.row]);
      expect(anchor.colOff + anchor.cx).toBeLessThanOrEqual(46 * 7 * PX);
      expect(anchor.rowOff + anchor.cy).toBeLessThanOrEqual((heightOf(sheet, i + 2)?.points ?? 0) * PT);
      // Smaller than the picture, in the same proportions, and not cut
      expect(anchor.cx).toBeLessThan(width * PX);
      expect(anchor.cx / anchor.cy).toBeCloseTo(width / height, 2);
      expect(anchor.cropped).toBe(false);
    });
    expect(anchors.map((anchor) => anchor.description)).toEqual(['Step 1', 'Step 2', 'Step 3']);
  });

  it('hides the picture of a row that a filter hides, as a picture that moves and sizes with its cell', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'a']])]);
    expect(anchorsOf(drawingOf(zip, 1)?.xml ?? '').map((anchor) => anchor.editAs)).toEqual(['twoCell']);
  });

  it('keeps each picture at full size in the file, so that it reads well when made larger', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'a'], ['2', pictureCell(tall, 'Step 2'), 'b']])]);
    const drawing = drawingOf(zip, 1);
    const relations = relationsOf(zip, drawing?.path ?? '');
    const kept = anchorsOf(drawing?.xml ?? '').map((anchor) => bytesIn(zip, resolve(drawing?.path ?? '', relations.get(anchor.embed)?.target ?? '')));
    expect(kept[0]?.equals(wide)).toBe(true);
    expect(kept[1]?.equals(tall)).toBe(true);
  });

  it('makes the row of a picture as tall as the picture, within what Excel takes, and leaves the other rows', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'a'], ['2', 'No picture', 'b'], ['3', pictureCell(tall, 'Step 3'), 'c']])]);
    const sheet = fileIn(zip, 'xl/worksheets/sheet1.xml');
    const anchors = anchorsOf(drawingOf(zip, 1)?.xml ?? '');
    for (const [row, anchor] of [
      [2, anchors[0]],
      [4, anchors[1]],
    ] as const) {
      const height = heightOf(sheet, row);
      expect(height?.custom).toBe(true);
      expect(height?.points ?? 0).toBeLessThanOrEqual(EXCEL_TALLEST_ROW);
      expect((height?.points ?? 0) * PT).toBeGreaterThanOrEqual((anchor?.rowOff ?? 0) + (anchor?.cy ?? 0));
    }
    expect(heightOf(sheet, 1)).toBeUndefined();
    expect(heightOf(sheet, 3)).toBeUndefined();
  });

  it('keeps a long text beside a picture in view, as a row of a set height does not grow for it', () => {
    // 20 lines fit in the tallest row that Excel takes, and are much taller than the picture.
    const lines = Array.from({ length: 20 }, (_, i) => `Line ${i + 1}`).join('\n');
    const zip = workbook([steps([[lines, pictureCell(png(1280, 160), 'Step 1'), 'a']])]);
    // Calibri 11 takes 15 points a line.
    expect(heightOf(fileIn(zip, 'xl/worksheets/sheet1.xml'), 2)?.points ?? 0).toBeGreaterThanOrEqual(20 * 15);
  });

  it('declares the pictures, their drawing and the links between them as OOXML asks, so that Excel opens the file without repairing it', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'Passed']])]);
    const types = fileIn(zip, '[Content_Types].xml');
    expect(types).toContain('<Default Extension="png" ContentType="image/png"/>');
    expect(types).toContain('<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
    // The drawing comes after the filter in a sheet, as the schema orders them, and is its only relationship.
    const sheet = fileIn(zip, 'xl/worksheets/sheet1.xml');
    expect(sheet).toMatch(/<autoFilter ref="[^"]+"\/><drawing r:id="[^"]+"\/><\/worksheet>$/);
    expect(relationsOf(zip, 'xl/worksheets/sheet1.xml').size).toBe(1);
    // Every picture points at a file of the zip, through a relationship of an image.
    const drawing = drawingOf(zip, 1);
    const relations = relationsOf(zip, drawing?.path ?? '');
    for (const anchor of anchorsOf(drawing?.xml ?? '')) {
      const relation = relations.get(anchor.embed);
      expect(relation?.type).toBe('http://schemas.openxmlformats.org/officeDocument/2006/relationships/image');
      expect(namesIn(zip)).toContain(resolve(drawing?.path ?? '', relation?.target ?? ''));
    }
    expect(drawing?.xml).toContain('<xdr:clientData/>');
  });

  it('gives each sheet with pictures its own drawing and files, and no drawing to a sheet without one', () => {
    const zip = workbook([
      steps([['1', pictureCell(wide, 'Step 1'), 'a']]),
      { name: 'Paths', columns: [{ header: 'ID', width: 10 }], rows: [['E2E-1']] },
      { ...steps([['1', pictureCell(tall, 'Size 1'), 'a']]), name: 'Layout' },
    ]);
    expect(drawingOf(zip, 2)).toBeNull();
    const first = drawingOf(zip, 1);
    const third = drawingOf(zip, 3);
    expect(first?.path).not.toBe(third?.path);
    const fileOf = (drawing: typeof first) =>
      resolve(drawing?.path ?? '', relationsOf(zip, drawing?.path ?? '').get(anchorsOf(drawing?.xml ?? '')[0]?.embed ?? '')?.target ?? '');
    expect(bytesIn(zip, fileOf(first)).equals(wide)).toBe(true);
    expect(bytesIn(zip, fileOf(third)).equals(tall)).toBe(true);
  });

  it('writes every XML part of the file so that it parses, as Excel repairs a file where one does not', () => {
    const zip = workbook([
      { name: 'Summary', plain: true, columns: [{ header: '', width: 20 }], rows: [['A & B < C "quoted"']] },
      steps([['1', pictureCell(wide, 'Step 1: "Press" <Save> & go'), 'Failed: "a" < b & c']]),
    ]);
    const parts = namesIn(zip).filter((name) => name.endsWith('.xml') || name.endsWith('.rels'));
    expect(parts).toEqual(expect.arrayContaining(['xl/drawings/drawing1.xml', 'xl/drawings/_rels/drawing1.xml.rels', 'xl/worksheets/_rels/sheet2.xml.rels']));
    for (const name of parts) {
      const parsed = new DOMParser().parseFromString(fileIn(zip, name), 'application/xml');
      expect(parsed.getElementsByTagName('parsererror'), name).toHaveLength(0);
    }
  });

  it('describes each file the same way in the directory of the zip, which Excel reads, as beside the file', () => {
    const zip = workbook([steps([['1', pictureCell(wide, 'Step 1'), 'a']])]);
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06054b50);
    const count = zip.readUInt16LE(end + 10);
    let at = zip.readUInt32LE(end + 16);
    expect(count).toBe(namesIn(zip).length);
    for (let i = 0; i < count; i += 1) {
      expect(zip.readUInt32LE(at)).toBe(0x02014b50);
      const method = zip.readUInt16LE(at + 10);
      const crc = zip.readUInt32LE(at + 16);
      const packedSize = zip.readUInt32LE(at + 20);
      const size = zip.readUInt32LE(at + 24);
      const nameLength = zip.readUInt16LE(at + 28);
      const local = zip.readUInt32LE(at + 42);
      const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
      // What the directory says must be what is there.
      expect(zip.readUInt16LE(local + 8), name).toBe(method);
      expect(zip.readUInt32LE(local + 18), name).toBe(packedSize);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const packed = zip.subarray(start, start + packedSize);
      const data = method === 0 ? packed : inflateRawSync(packed);
      expect(data.length, name).toBe(size);
      expect(crc32(data), name).toBe(crc);
      at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    }
  });

  it('keeps the row of a picture within what Excel takes, also when a text beside it is longer', () => {
    const lines = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}`).join('\n');
    const zip = workbook([steps([[lines, pictureCell(wide, 'Step 1'), 'a']])]);
    const height = heightOf(fileIn(zip, 'xl/worksheets/sheet1.xml'), 2)?.points ?? 0;
    expect(height).toBeLessThanOrEqual(EXCEL_TALLEST_ROW);
    expect(height).toBeGreaterThan(300);
  });

  it('leaves out a picture that is not a PNG, and keeps the text of its cell', () => {
    const zip = workbook([steps([['1', { value: 'None', picture: { png: Buffer.from('not a picture'), description: 'Step 1' } }, 'a']])]);
    expect(drawingOf(zip, 1)).toBeNull();
    expect(cellText(fileIn(zip, 'xl/worksheets/sheet1.xml'), 'B2')).toBe('None');
    expect(namesIn(zip).some((name) => name.startsWith('xl/media/'))).toBe(false);
  });

  it('leaves out a PNG whose end is missing, as Excel would show it broken', () => {
    const zip = workbook([steps([['1', { value: 'None', picture: { png: wide.subarray(0, wide.length - 6), description: 'Step 1' } }, 'a']])]);
    expect(drawingOf(zip, 1)).toBeNull();
    expect(namesIn(zip).some((name) => name.startsWith('xl/media/'))).toBe(false);
  });
});
