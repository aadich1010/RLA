import "server-only";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import * as cheerio from "cheerio";

export interface XlsxSheetInput {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null | undefined>>;
}

export interface ParsedXlsxSheet {
  name: string;
  headers: string[];
  rows: Record<string, string>[];
}

const MAX_UNCOMPRESSED_BYTES = 25 * 1024 * 1024; // 25 MB zip-bomb safety ceiling
const MAX_ZIP_ENTRIES = 128;

// ----------------------------------------------------------------------------
// CRC32 & Minimal RFC-1952 / PKZIP Store+Deflate Archive Builder & Reader
// ----------------------------------------------------------------------------
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const rawBuf = entry.content;
    const compressedBuf = deflateRawSync(rawBuf);
    const checksum = crc32(rawBuf);

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5821, 12); // mod date
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressedBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra length

    localParts.push(localHeader, nameBuf, compressedBuf);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // compression: deflate
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5821, 14); // mod date
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressedBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative local header offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

function extractZipEntries(zipBuf: Buffer): Map<string, Buffer> {
  // Locate End of Central Directory signature (0x06054b50) scanning backwards
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuf.length - 65557);
  for (let i = zipBuf.length - 22; i >= minOffset; i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error("Invalid Excel (.xlsx) archive structure.");
  }

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  const centralDirOffset = zipBuf.readUInt32LE(eocdOffset + 16);

  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error("Excel file contains too many internal entries.");
  }

  const files = new Map<string, Buffer>();
  let cursor = centralDirOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > zipBuf.length || zipBuf.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("Corrupted Excel archive directory.");
    }

    const compressionMethod = zipBuf.readUInt16LE(cursor + 10);
    const compressedSize = zipBuf.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuf.readUInt32LE(cursor + 24);
    const nameLen = zipBuf.readUInt16LE(cursor + 28);
    const extraLen = zipBuf.readUInt16LE(cursor + 30);
    const commentLen = zipBuf.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(cursor + 42);

    const entryName = zipBuf
      .subarray(cursor + 46, cursor + 46 + nameLen)
      .toString("utf8")
      .replace(/^\/+/, "");

    cursor += 46 + nameLen + extraLen + commentLen;

    if (entryName.endsWith("/") || entryName.includes("..")) {
      continue;
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
      throw new Error("Excel file exceeds safe uncompressed size limit.");
    }

    if (
      localHeaderOffset + 30 > zipBuf.length ||
      zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      throw new Error("Corrupted Excel entry header.");
    }

    const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > zipBuf.length) {
      throw new Error("Truncated Excel file payload.");
    }

    const rawSlice = zipBuf.subarray(dataStart, dataEnd);
    let content: Buffer;

    if (compressionMethod === 0) {
      content = Buffer.from(rawSlice);
    } else if (compressionMethod === 8) {
      content = inflateRawSync(rawSlice, { maxOutputLength: MAX_UNCOMPRESSED_BYTES });
    } else {
      throw new Error("Unsupported Excel compression format.");
    }

    files.set(entryName, content);
  }

  return files;
}

// ----------------------------------------------------------------------------
// XML Helpers for OOXML (.xlsx)
// ----------------------------------------------------------------------------
function escapeXml(value: string): string {
  return value
    // Strip illegal XML 1.0 control characters
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeSheetName(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .replace(/[\\/*?:[\]]/g, " ")
    .trim()
    .slice(0, 31);
  return cleaned || `Sheet${fallbackIndex}`;
}

function indexToColumnLetter(index: number): string {
  let n = index + 1;
  let result = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function columnLetterToIndex(letters: string): number {
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

function buildWorksheetXml(sheet: XlsxSheetInput): string {
  const colWidths = sheet.headers.map((header) => Math.min(48, Math.max(14, header.length + 4)));

  for (const row of sheet.rows.slice(0, 200)) {
    row.forEach((cell, idx) => {
      if (idx < colWidths.length && cell !== null && cell !== undefined) {
        const len = String(cell).split("\n")[0]?.length ?? 0;
        colWidths[idx] = Math.min(48, Math.max(colWidths[idx]!, Math.min(len + 3, 44)));
      }
    });
  }

  const colsXml = colWidths
    .map(
      (width, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
    )
    .join("");

  const renderCell = (
    colIndex: number,
    rowNumber: number,
    value: string | number | boolean | null | undefined,
    styleId: number
  ) => {
    const ref = `${indexToColumnLetter(colIndex)}${rowNumber}`;
    if (value === null || value === undefined || value === "") {
      return `<c r="${ref}" s="${styleId}"/>`;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return `<c r="${ref}" s="${styleId}"><v>${value}</v></c>`;
    }
    const text = typeof value === "boolean" ? (value ? "true" : "false") : String(value);
    return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
  };

  const rowsXmlParts: string[] = [];

  // Header row (style 1: Navy fill + bold white text)
  const headerCells = sheet.headers
    .map((h, colIdx) => renderCell(colIdx, 1, h, 1))
    .join("");
  rowsXmlParts.push(`<row r="1" ht="24" customHeight="1">${headerCells}</row>`);

  // Data rows (style 2: thin borders + wrap text)
  sheet.rows.forEach((row, rowIdx) => {
    const rowNumber = rowIdx + 2;
    const cells = sheet.headers
      .map((_, colIdx) => renderCell(colIdx, rowNumber, row[colIdx], 2))
      .join("");
    rowsXmlParts.push(`<row r="${rowNumber}">${cells}</row>`);
  });

  const lastCol = indexToColumnLetter(Math.max(0, sheet.headers.length - 1));
  const lastRow = Math.max(1, sheet.rows.length + 1);

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${lastCol}${lastRow}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXmlParts.join("")}</sheetData>
</worksheet>`;
}

/**
 * Generates a native, multi-sheet OOXML Microsoft Excel (.xlsx) workbook Buffer
 * with zero third-party zip dependencies.
 */
export function buildXlsxWorkbook(sheets: XlsxSheetInput[]): Buffer {
  const safeSheets = sheets.map((s, idx) => ({
    ...s,
    name: sanitizeSheetName(s.name, idx + 1),
  }));

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${safeSheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("\n  ")}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${safeSheets
      .map(
        (s, i) =>
          `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
      )
      .join("\n    ")}
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${safeSheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("\n  ")}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="10"/><color rgb="FF0A1128"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFAF9F6"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0A1128"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;

  const entries: Array<{ name: string; content: Buffer }> = [
    { name: "[Content_Types].xml", content: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", content: Buffer.from(rootRelsXml, "utf8") },
    { name: "xl/workbook.xml", content: Buffer.from(workbookXml, "utf8") },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: Buffer.from(workbookRelsXml, "utf8"),
    },
    { name: "xl/styles.xml", content: Buffer.from(stylesXml, "utf8") },
  ];

  safeSheets.forEach((sheet, i) => {
    entries.push({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content: Buffer.from(buildWorksheetXml(sheet), "utf8"),
    });
  });

  return buildZipBuffer(entries);
}

/**
 * Parses a native OOXML Excel (.xlsx) workbook Buffer into sheet objects.
 * Supports sharedStrings.xml, inlineStr, numeric, and boolean cells.
 */
export function parseXlsxWorkbook(buffer: Buffer): ParsedXlsxSheet[] {
  const zipEntries = extractZipEntries(buffer);

  const workbookXmlBuf = zipEntries.get("xl/workbook.xml");
  const workbookRelsBuf = zipEntries.get("xl/_rels/workbook.xml.rels");
  if (!workbookXmlBuf || !workbookRelsBuf) {
    throw new Error("Invalid Excel workbook: missing workbook metadata.");
  }

  // Parse shared strings if present (Microsoft Excel saves strings here)
  const sharedStrings: string[] = [];
  const sharedStringsBuf = zipEntries.get("xl/sharedStrings.xml");
  if (sharedStringsBuf) {
    const $ss = cheerio.load(sharedStringsBuf.toString("utf8"), { xmlMode: true });
    $ss("si").each((_, si) => {
      const text = $ss(si)
        .find("t")
        .map((__, t) => $ss(t).text())
        .get()
        .join("");
      sharedStrings.push(text);
    });
  }

  // Map relationship r:id -> worksheet archive path
  const relMap = new Map<string, string>();
  const $rels = cheerio.load(workbookRelsBuf.toString("utf8"), { xmlMode: true });
  $rels("Relationship").each((_, rel) => {
    const id = $rels(rel).attr("Id");
    const target = $rels(rel).attr("Target");
    if (id && target) {
      const normalized = target.startsWith("/")
        ? target.slice(1)
        : target.startsWith("xl/")
          ? target
          : `xl/${target.replace(/^\.?\//, "")}`;
      relMap.set(id, normalized);
    }
  });

  const $wb = cheerio.load(workbookXmlBuf.toString("utf8"), { xmlMode: true });
  const parsedSheets: ParsedXlsxSheet[] = [];

  $wb("sheet").each((_, sheetEl) => {
    const name = $wb(sheetEl).attr("name") || "Sheet";
    const rId = $wb(sheetEl).attr("r:id") || $wb(sheetEl).attr("id");
    if (!rId) return;

    const sheetPath = relMap.get(rId);
    if (!sheetPath) return;

    const sheetBuf = zipEntries.get(sheetPath);
    if (!sheetBuf) return;

    const $sheet = cheerio.load(sheetBuf.toString("utf8"), { xmlMode: true });
    const matrix: string[][] = [];

    $sheet("sheetData > row").each((_, rowEl) => {
      const rowValues: string[] = [];
      let fallbackColIdx = 0;

      $sheet(rowEl)
        .children("c")
        .each((__, cellEl) => {
          const ref = $sheet(cellEl).attr("r") || "";
          const colMatch = ref.match(/^([A-Z]+)/i);
          const colIdx = colMatch
            ? columnLetterToIndex(colMatch[1]!.toUpperCase())
            : fallbackColIdx;
          fallbackColIdx = colIdx + 1;

          const cellType = $sheet(cellEl).attr("t") || "";
          let value = "";

          if (cellType === "s") {
            const idx = Number($sheet(cellEl).children("v").text());
            value = Number.isInteger(idx) ? (sharedStrings[idx] ?? "") : "";
          } else if (cellType === "inlineStr") {
            value = $sheet(cellEl)
              .find("is t")
              .map((___, t) => $sheet(t).text())
              .get()
              .join("");
          } else if (cellType === "b") {
            value = $sheet(cellEl).children("v").text().trim() === "1" ? "true" : "false";
          } else {
            value = $sheet(cellEl).children("v").text();
          }

          rowValues[colIdx] = value;
        });

      if (rowValues.some((cell) => (cell ?? "").trim().length > 0)) {
        matrix.push(rowValues);
      }
    });

    if (matrix.length === 0) {
      parsedSheets.push({ name, headers: [], rows: [] });
      return;
    }

    const headers = (matrix[0] ?? []).map((h) => (h ?? "").trim());
    const rows: Record<string, string>[] = [];

    for (let r = 1; r < matrix.length; r++) {
      const line = matrix[r] ?? [];
      const record: Record<string, string> = {};
      let hasAnyValue = false;

      headers.forEach((header, idx) => {
        if (!header) return;
        const val = (line[idx] ?? "").trim();
        if (val.length > 0) hasAnyValue = true;
        record[header] = val;
      });

      if (hasAnyValue) {
        rows.push(record);
      }
    }

    parsedSheets.push({ name, headers, rows });
  });

  return parsedSheets;
}
