import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { workbook } from '../../../e2e/report/xlsx';

/** The text of a file in a zip of the workbook */
function fileIn(zip: Buffer, name: string) {
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
    const size = zip.readUInt32LE(at + 18);
    const nameLength = zip.readUInt16LE(at + 26);
    const start = at + 30 + nameLength + zip.readUInt16LE(at + 28);
    if (zip.toString('utf8', at + 30, at + 30 + nameLength) === name) return inflateRawSync(zip.subarray(start, start + size)).toString('utf8');
    at = start + size;
  }
  throw new Error(`${name} is not in the workbook`);
}

const cellText = (xml: string, ref: string) => new RegExp(`<c r="${ref}"[^>]*><is><t xml:space="preserve">([^<]*)</t>`).exec(xml)?.[1];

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
