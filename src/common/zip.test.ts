/**
 * @jest-environment node
 */
import { buildZip } from "./zip";

describe("buildZip", () => {
  test("creates a valid ZIP archive with local headers, central directory, and EOCD", () => {
    const encoder = new TextEncoder();
    const zip = buildZip([
      { name: "01-测试文件.pdf", data: encoder.encode("PDF-DATA-1") },
      { name: "02-second.pdf", data: encoder.encode("PDF-DATA-2") },
    ]);

    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    // Local file header signature at start
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // End of central directory signature at end - 22
    const eocdOffset = zip.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    // Entry count = 2
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
  });
});
