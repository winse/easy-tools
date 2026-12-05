/**
 * @jest-environment node
 */
import { PDFDocument, PageSizes } from "pdf-lib";
import { createPdf, placeImage } from "./createPdf";
import { ImageFile } from "../../features/image-to-pdf/imageToPdfSlice";

// Minimal valid 1x1 transparent PNG
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function createMockPngFile(name: string): File {
  const bytes = Uint8Array.from(Buffer.from(TINY_PNG_BASE64, "base64"));
  return {
    name,
    type: "image/png",
    size: bytes.byteLength,
    lastModified: Date.now(),
    arrayBuffer: async () =>
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as unknown as File;
}

function transformPoint(
  x: number,
  y: number,
  u: number,
  v: number,
  deg: number
) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: x + u * Math.cos(rad) - v * Math.sin(rad),
    y: y + u * Math.sin(rad) + v * Math.cos(rad),
  };
}

describe("placeImage", () => {
  const box = { x: 20, y: 30, width: 400, height: 600 };
  const image = { width: 200, height: 100 };

  test.each([0, 90, 180, 270])("centers rotated bounding box for %d° clockwise", (rotation) => {
    const placed = placeImage(image, rotation, box);
    const corners = [
      transformPoint(placed.x, placed.y, 0, 0, placed.rotate),
      transformPoint(placed.x, placed.y, placed.width, 0, placed.rotate),
      transformPoint(placed.x, placed.y, 0, placed.height, placed.rotate),
      transformPoint(placed.x, placed.y, placed.width, placed.height, placed.rotate),
    ];

    const minX = Math.min(...corners.map((c) => c.x));
    const maxX = Math.max(...corners.map((c) => c.x));
    const minY = Math.min(...corners.map((c) => c.y));
    const maxY = Math.max(...corners.map((c) => c.y));

    expect((minX + maxX) / 2).toBeCloseTo(box.x + box.width / 2, 5);
    expect((minY + maxY) / 2).toBeCloseTo(box.y + box.height / 2, 5);
    expect(minX).toBeGreaterThanOrEqual(box.x - 1e-6);
    expect(maxX).toBeLessThanOrEqual(box.x + box.width + 1e-6);
    expect(minY).toBeGreaterThanOrEqual(box.y - 1e-6);
    expect(maxY).toBeLessThanOrEqual(box.y + box.height + 1e-6);
  });

  test("maps 90° clockwise rotation to pdf-lib 270° (top-left moves to top-right)", () => {
    const placed = placeImage(image, 90, box);
    expect(placed.rotate).toBe(270);
    const topLeftAfter = transformPoint(placed.x, placed.y, 0, placed.height, placed.rotate);
    const bottomLeftAfter = transformPoint(placed.x, placed.y, 0, 0, placed.rotate);
    expect(topLeftAfter.x).toBeGreaterThan(bottomLeftAfter.x);
    expect(topLeftAfter.y).toBeCloseTo(bottomLeftAfter.y, 5);
  });
});

describe("createPdf", () => {
  test("exports Chinese filename image without WinAnsi encoding error", async () => {
    const item: ImageFile = {
      id: "1",
      file: createMockPngFile("身份证照片_测试.png"),
      rotation: 90,
    };

    const bytes = await createPdf([item], "A4", "纵向", "窄边距");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(PageSizes.A4[0], 2);
    expect(height).toBeCloseTo(PageSizes.A4[1], 2);
  });
});
