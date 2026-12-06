/**
 * @jest-environment node
 */
import { PDFDocument, PageSizes, rgb } from "pdf-lib";
import { parseDateString } from "../../common/format";
import { buildInvoiceCsv, exportInvoices } from "./savePdf";
import { InvoiceItem } from "../../features/invoice/invoiceSlice";

async function makePdfFile(
  name: string,
  pageCount: number,
  size: [number, number] = [600, 400]
): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage(size);
    page.drawRectangle({ x: 10, y: 10, width: 100, height: 50, color: rgb(0.9, 0.9, 0.9) });
  }
  const bytes = await doc.save();
  return {
    name,
    type: "application/pdf",
    size: bytes.byteLength,
    lastModified: Date.now(),
    arrayBuffer: async () =>
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as unknown as File;
}

function makeInvoice(id: string, file: File, overrides: Partial<InvoiceItem> = {}): InvoiceItem {
  return {
    id,
    file,
    type: "餐饮服务",
    time: parseDateString("2025-01-01"),
    invoiceId: `12345678${id}`,
    amount: 100,
    ...overrides,
  };
}

describe("exportInvoices", () => {
  test("A4-2 uses portrait PageSizes.A4 dimensions", async () => {
    const file = await makePdfFile("inv1.pdf", 1);
    const bytes = await exportInvoices([makeInvoice("1", file)], "A4-2");
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(PageSizes.A4[0], 2);
    expect(height).toBeCloseTo(PageSizes.A4[1], 2);
  });

  test("A4-4 uses landscape A4 dimensions", async () => {
    const file = await makePdfFile("inv1.pdf", 1);
    const bytes = await exportInvoices([makeInvoice("1", file)], "A4-4");
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(PageSizes.A4[1], 2);
    expect(height).toBeCloseTo(PageSizes.A4[0], 2);
  });

  test("preserves all pages of multi-page invoices in A4-2 layout", async () => {
    const twoPageFile = await makePdfFile("multi.pdf", 2);
    const onePageFile = await makePdfFile("single.pdf", 1);
    const bytes = await exportInvoices(
      [makeInvoice("1", twoPageFile), makeInvoice("2", onePageFile)],
      "A4-2"
    );
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPageCount()).toBe(2);
  });

  test("original layout copies all source pages with original dimensions", async () => {
    const file = await makePdfFile("orig.pdf", 2, [500, 300]);
    const bytes = await exportInvoices([makeInvoice("1", file)], "original");
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPageCount()).toBe(2);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(500, 2);
    expect(height).toBeCloseTo(300, 2);
  });
});

describe("buildInvoiceCsv", () => {
  test("neutralizes CSV formula injection characters", async () => {
    const file = await makePdfFile("=cmd.pdf", 1);
    const csv = buildInvoiceCsv([
      makeInvoice("1", file, { payer: "=SUM(A1:A2)", receivingCompany: "+EvilCo" }),
    ]);
    expect(csv).toContain(`"'=SUM(A1:A2)"`);
    expect(csv).toContain(`"'+EvilCo"`);
    expect(csv).toContain(`"'=cmd.pdf"`);
  });
});
