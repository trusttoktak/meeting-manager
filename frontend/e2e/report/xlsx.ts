import { crc32, deflateRawSync } from 'node:zlib';

/**
 * A small writer of .xlsx files: text and numbers, a few styles, pictures in cells and a header row that stays in view.
 * Enough for the report, so that the project needs no library for it.
 */

export type Style = 'plain' | 'header' | 'wrap' | 'passed' | 'failed' | 'skipped' | 'title' | 'label';

export interface Cell {
  value: string | number;
  style?: Style;
  /** Shown whole inside the cell, over its value: made smaller in its proportions, and kept at full size in the file */
  picture?: Picture;
}

export interface Picture {
  png: Uint8Array;
  /** The alternative text, which a screen reader reads */
  description: string;
}

export interface Sheet {
  name: string;
  columns: { header: string; width: number }[];
  rows: (Cell | string | number)[][];
  /** No header row and no filter, such as for a summary */
  plain?: boolean;
}

const STYLES: Style[] = ['plain', 'header', 'wrap', 'passed', 'failed', 'skipped', 'title', 'label'];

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

/** The width and height of a PNG, from its header, or null when it is not a whole one, such as a file cut off */
function pngSize(png: Uint8Array) {
  const bytes = Buffer.from(png.buffer, png.byteOffset, png.byteLength);
  if (bytes.length < 24 + PNG_END.length || !bytes.subarray(0, 8).equals(PNG_SIGNATURE) || bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
  if (!bytes.subarray(bytes.length - PNG_END.length).equals(PNG_END)) return null;
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height } : null;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** The last chunk of every PNG, IEND, which has no data */
const PNG_END = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

/** Whether a picture can be shown in a cell: a whole PNG */
export const isPng = (png: Uint8Array) => pngSize(png) !== null;

/**
 * Sizes as Excel takes them: a column of width 1 is 7 pixels with Calibri 11, the font of this workbook, a line of it
 * is 15 points, a pixel is 3/4 of a point, and a drawing counts in EMU, 9525 to a pixel.
 */
const PX_PER_WIDTH = 7;
const PT_PER_LINE = 15;
const PT_PER_PX = 0.75;
const EMU_PER_PX = 9525;
/** Excel takes a row of at most 409.5 points. */
const TALLEST_ROW = 409;
/** The space between a picture and the lines of its cell */
const GAP = 4;
/** A picture is made smaller to fit in this, so that a whole page is seen in one row. */
const PICTURE_WIDTH = 300;
const PICTURE_HEIGHT = 480;

/** The size of a picture in its cell, in pixels, in the proportions of the picture and never larger than it */
function fitPicture(size: { width: number; height: number }, columnWidth: number) {
  const room = Math.min(PICTURE_WIDTH, Math.floor(columnWidth * PX_PER_WIDTH) - 2 * GAP);
  const scale = Math.min(1, room / size.width, PICTURE_HEIGHT / size.height);
  return { width: size.width * scale, height: size.height * scale };
}

/** About how tall a text is when it wraps in a column, in points. It errs on the tall side, as a cut text is worse. */
const textHeight = (text: string, columnWidth: number) => {
  const perLine = Math.max(1, Math.floor(columnWidth) - 1);
  const lines = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0);
  return lines * PT_PER_LINE + GAP;
};

interface Placed {
  col: number;
  row: number;
  width: number;
  height: number;
  picture: Picture;
}

/** A, B, …, Z, AA */
const column = (index: number): string => (index < 26 ? '' : column(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26));

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/** A sheet, its relationships, and the pictures that its drawing places, which is drawing number `drawing` if it has any */
function sheetXml(sheet: Sheet, drawing: number) {
  const placed: Placed[] = [];
  const header = sheet.plain ? [] : [sheet.columns.map((c): Cell => ({ value: c.header, style: 'header' }))];
  const rows = [...header, ...sheet.rows].map((cells, r) => {
    let pictureHeight = 0;
    let tallestText = 0;
    const xml = cells.map((raw, c) => {
      const cell: Cell = typeof raw === 'object' ? raw : { value: raw };
      const ref = `${column(c)}${r + 1}`;
      const columnWidth = sheet.columns[c]?.width ?? 10;
      const size = cell.picture ? pngSize(cell.picture.png) : null;
      if (cell.picture && size) {
        const fitted = fitPicture(size, columnWidth);
        placed.push({ col: c, row: r, ...fitted, picture: cell.picture });
        pictureHeight = Math.max(pictureHeight, (fitted.height + 2 * GAP) * PT_PER_PX);
      } else if (typeof cell.value === 'string') {
        tallestText = Math.max(tallestText, textHeight(cell.value, columnWidth));
      }
      const style = STYLES.indexOf(cell.style ?? 'wrap');
      return typeof cell.value === 'number'
        ? `<c r="${ref}" s="${style}"><v>${cell.value}</v></c>`
        : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(fit(cell.value))}</t></is></c>`;
    });
    // A row of a picture has a set height, which Excel does not make taller for its texts.
    const height = Math.min(TALLEST_ROW, Math.ceil(Math.max(pictureHeight, tallestText)));
    return pictureHeight > 0 ? `<row r="${r + 1}" ht="${height}" customHeight="1">${xml.join('')}</row>` : `<row r="${r + 1}">${xml.join('')}</row>`;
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
    // The schema puts the drawing after the filter.
    (placed.length ? '<drawing r:id="rId1"/>' : '') +
    '</worksheet>';
  const rels = placed.length
    ? XML +
      `<Relationships xmlns="${PACKAGE_REL}">` +
      `<Relationship Id="rId1" Type="${REL}/drawing" Target="../drawings/drawing${drawing}.xml"/>` +
      '</Relationships>'
    : null;
  return { xml, rels, placed };
}

const PACKAGE_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const DRAWING_MAIN = 'http://schemas.openxmlformats.org/drawingml/2006/main';

/**
 * The drawing of a sheet: each picture inside its own cell, from a little inside its top left to where its size ends.
 * It moves and sizes with its cell, so a filter that hides the row hides the picture. `media` is the number of the file
 * of each picture.
 */
function drawingXml(placed: Placed[], media: number[]) {
  const emu = (px: number) => Math.round(px * EMU_PER_PX);
  const anchors = placed.map((item, i) => {
    const point = (tag: string, x: number, y: number) =>
      `<xdr:${tag}><xdr:col>${item.col}</xdr:col><xdr:colOff>${emu(x)}</xdr:colOff><xdr:row>${item.row}</xdr:row><xdr:rowOff>${emu(y)}</xdr:rowOff></xdr:${tag}>`;
    return (
      '<xdr:twoCellAnchor editAs="twoCell">' +
      point('from', GAP, GAP) +
      point('to', GAP + item.width, GAP + item.height) +
      '<xdr:pic>' +
      `<xdr:nvPicPr><xdr:cNvPr id="${i + 1}" name="Picture ${media[i]}" descr="${escape(item.picture.description)}"/>` +
      '<xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
      `<xdr:blipFill><a:blip r:embed="rId${i + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
      `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(item.width)}" cy="${emu(item.height)}"/></a:xfrm>` +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>' +
      '</xdr:pic>' +
      '<xdr:clientData/>' +
      '</xdr:twoCellAnchor>'
    );
  });
  const rels =
    XML +
    `<Relationships xmlns="${PACKAGE_REL}">` +
    media.map((n, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/image" Target="../media/image${n}.png"/>`).join('') +
    '</Relationships>';
  return { xml: XML + `<xdr:wsDr xmlns:xdr="${DRAWING}" xmlns:a="${DRAWING_MAIN}" xmlns:r="${REL}">${anchors.join('')}</xdr:wsDr>`, rels };
}

/** Fonts, fills and borders, in the order of STYLES */
const STYLES_XML =
  XML +
  `<styleSheet xmlns="${MAIN}">` +
  '<fonts count="3">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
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
  '<cellXfs count="8">' +
  '<xf/>' +
  '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="1" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="1" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '<xf fontId="2" applyFont="1"/>' +
  '<xf fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
  '</cellXfs>' +
  '</styleSheet>';

/** The parts of the workbook, by their path in the file */
function parts(sheets: Sheet[]) {
  const files = new Map<string, string | Uint8Array>();
  const names = sheets.map((s) => s.name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31));
  // Each sheet with pictures has its own drawing, and each picture its own file.
  let drawings = 0;
  let pictures = 0;
  const written = sheets.map((sheet) => {
    const result = sheetXml(sheet, drawings + 1);
    if (result.placed.length === 0) return { ...result, drawing: 0, media: [] };
    drawings += 1;
    return { ...result, drawing: drawings, media: result.placed.map(() => (pictures += 1)) };
  });
  files.set(
    '[Content_Types].xml',
    XML +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      (pictures ? '<Default Extension="png" ContentType="image/png"/>' : '') +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join('') +
      written
        .filter((item) => item.drawing)
        .map((item) => `<Override PartName="/xl/drawings/drawing${item.drawing}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`)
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
  written.forEach(({ xml, rels, placed, drawing, media }, i) => {
    files.set(`xl/worksheets/sheet${i + 1}.xml`, xml);
    if (rels) files.set(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, rels);
    if (!drawing) return;
    const parts = drawingXml(placed, media);
    files.set(`xl/drawings/drawing${drawing}.xml`, parts.xml);
    files.set(`xl/drawings/_rels/drawing${drawing}.xml.rels`, parts.rels);
    placed.forEach((item, n) => files.set(`xl/media/image${media[n]}.png`, item.picture.png));
  });
  return files;
}

/** A zip file, as the format of .xlsx needs it. A picture is stored as it is, as a PNG is packed already. */
function zip(files: Map<string, string | Uint8Array>, at: Date) {
  const time = (at.getHours() << 11) | (at.getMinutes() << 5) | Math.floor(at.getSeconds() / 2);
  const date = ((at.getFullYear() - 1980) << 9) | ((at.getMonth() + 1) << 5) | at.getDate();
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of files) {
    const stored = typeof content !== 'string';
    const data = stored ? Buffer.from(content.buffer, content.byteOffset, content.byteLength) : Buffer.from(content, 'utf8');
    const packed = stored ? data : deflateRawSync(data);
    const method = stored ? 0 : 8;
    const nameBytes = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // Names are UTF-8.
    local.writeUInt16LE(method, 8); // 8: deflate, 0: stored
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
    central.writeUInt16LE(method, 10);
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
