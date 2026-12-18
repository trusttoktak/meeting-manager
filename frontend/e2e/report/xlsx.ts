import { crc32, deflateRawSync } from 'node:zlib';

/**
 * A small writer of .xlsx files: text and numbers, a few styles, links to files and a header row that stays in view.
 * Enough for the report, so that the project needs no library for it.
 */

export type Style = 'plain' | 'header' | 'wrap' | 'passed' | 'failed' | 'skipped' | 'link' | 'title' | 'label';

export interface Cell {
  value: string | number;
  style?: Style;
  /** A file next to the workbook, such as a picture */
  link?: string;
}

export interface Sheet {
  name: string;
  columns: { header: string; width: number }[];
  rows: (Cell | string | number)[][];
  /** No header row and no filter, such as for a summary */
  plain?: boolean;
}

const STYLES: Style[] = ['plain', 'header', 'wrap', 'passed', 'failed', 'skipped', 'link', 'title', 'label'];

/** XML 1.0 has no place for most control characters, such as the colors of a terminal. */
const clean = (text: string) =>
  text
    // eslint-disable-next-line no-control-regex -- removes them
    .replace(/\u001b\[[0-9;]*m/g, '')
    // eslint-disable-next-line no-control-regex -- removes them
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const escape = (text: string) =>
  clean(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Excel takes at most this many characters in a cell, and calls a file with more damaged. */
const CELL_LIMIT = 32_767;

/** The text of a cell, cut to what Excel takes, with "…" at the end when it was cut */
const fit = (text: string) => {
  const kept = clean(text);
  return kept.length <= CELL_LIMIT ? kept : `${kept.slice(0, CELL_LIMIT - 1)}…`;
};

/** A, B, …, Z, AA */
const column = (index: number): string => (index < 26 ? '' : column(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26));

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function sheetXml(sheet: Sheet) {
  const links: { ref: string; target: string }[] = [];
  const header = sheet.plain ? [] : [sheet.columns.map((c): Cell => ({ value: c.header, style: 'header' }))];
  const rows = [...header, ...sheet.rows].map((cells, r) => {
    const xml = cells.map((raw, c) => {
      const cell: Cell = typeof raw === 'object' ? raw : { value: raw };
      const ref = `${column(c)}${r + 1}`;
      if (cell.link) links.push({ ref, target: cell.link });
      const style = STYLES.indexOf(cell.style ?? (cell.link ? 'link' : 'wrap'));
      return typeof cell.value === 'number'
        ? `<c r="${ref}" s="${style}"><v>${cell.value}</v></c>`
        : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(fit(cell.value))}</t></is></c>`;
    });
    return `<row r="${r + 1}">${xml.join('')}</row>`;
  });
  const last = `${column(sheet.columns.length - 1)}${Math.max(rows.length, 1)}`;
  const xml =
    XML +
    `<worksheet xmlns="${MAIN}" xmlns:r="${REL}">` +
    (sheet.plain
      ? ''
      : '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>') +
    `<cols>${sheet.columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>`).join('')}</cols>` +
    `<sheetData>${rows.join('')}</sheetData>` +
    (sheet.plain || sheet.rows.length === 0 ? '' : `<autoFilter ref="A1:${last}"/>`) +
    (links.length ? `<hyperlinks>${links.map((l, i) => `<hyperlink ref="${l.ref}" r:id="rId${i + 1}"/>`).join('')}</hyperlinks>` : '') +
    '</worksheet>';
  const rels = links.length
    ? XML +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      links
        .map((l, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/hyperlink" Target="${escape(encodeURI(l.target))}" TargetMode="External"/>`)
        .join('') +
      '</Relationships>'
    : null;
  return { xml, rels };
}

/** Fonts, fills and borders, in the order of STYLES */
const STYLES_XML =
  XML +
  `<styleSheet xmlns="${MAIN}">` +
  '<fonts count="4">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
  '<font><u/><sz val="11"/><color rgb="FF1D5BBF"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="14"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="6">' +
  '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFD9F2E0"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFADBD8"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="2"><border/><border><left style="thin"><color rgb="FFC9D1DC"/></left><right style="thin"><color rgb="FFC9D1DC"/></right>' +
  '<top style="thin"><color rgb="FFC9D1DC"/></top><bottom style="thin"><color rgb="FFC9D1DC"/></bottom></border></borders>' +
  '<cellStyleXfs count="1"><xf/></cellStyleXfs>' +
  '<cellXfs count="9">' +
  '<xf/>' +
  '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="1" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="1" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="2" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="3" applyFont="1"/>' +
  '<xf fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '</cellXfs>' +
  '</styleSheet>';

/** The parts of the workbook, by their path in the file */
function parts(sheets: Sheet[]) {
  const files = new Map<string, string>();
  const names = sheets.map((s) => s.name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31));
  files.set(
    '[Content_Types].xml',
    XML +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join('') +
      '</Types>',
  );
  files.set(
    '_rels/.rels',
    XML +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>` +
      '</Relationships>',
  );
  files.set(
    'xl/workbook.xml',
    XML +
      `<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>` +
      names.map((name, i) => `<sheet name="${escape(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets>' +
      // Excel shows a filter only with its name defined.
      '<definedNames>' +
      sheets
        .map((s, i) =>
          s.plain || s.rows.length === 0
            ? ''
            : `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${escape(names[i] ?? '')}'!$A$1:$${column(s.columns.length - 1)}$${s.rows.length + 1}</definedName>`,
        )
        .join('') +
      '</definedNames></workbook>',
  );
  files.set(
    'xl/_rels/workbook.xml.rels',
    XML +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/>` +
      '</Relationships>',
  );
  files.set('xl/styles.xml', STYLES_XML);
  sheets.forEach((sheet, i) => {
    const { xml, rels } = sheetXml(sheet);
    files.set(`xl/worksheets/sheet${i + 1}.xml`, xml);
    if (rels) files.set(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, rels);
  });
  return files;
}

/** A zip file, as the format of .xlsx needs it */
function zip(files: Map<string, string>, at: Date) {
  const time = (at.getHours() << 11) | (at.getMinutes() << 5) | Math.floor(at.getSeconds() / 2);
  const date = ((at.getFullYear() - 1980) << 9) | ((at.getMonth() + 1) << 5) | at.getDate();
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, 'utf8');
    const packed = deflateRawSync(data);
    const nameBytes = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // Names are UTF-8.
    local.writeUInt16LE(8, 8); // Deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, packed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + packed.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

export const workbook = (sheets: Sheet[], at = new Date()) => zip(parts(sheets), at);
