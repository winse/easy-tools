import {
  degrees,
  PageSizes,
  PDFDocument,
  PDFEmbeddedPage,
  PDFPage,
  PDFPageDrawPageOptions,
  rgb,
} from "pdf-lib";
import { formatDate } from "../../common/format";
import { InvoiceItem } from "../../features/invoice/invoiceSlice";

export type InvoiceLayout = "A4-2" | "A4-4" | "original";

const LAYOUT_ROWS: Record<InvoiceLayout, number> = {
  "A4-2": 2,
  "A4-4": 2,
  original: 1,
};
const LAYOUT_COLS: Record<InvoiceLayout, number> = {
  "A4-2": 1,
  "A4-4": 2,
  original: 1,
};

function drawEmbeddedPage(
  page: PDFPage,
  embedded: PDFEmbeddedPage,
  box: { x: number; y: number; width: number; height: number },
  rotate = false
) {
  const scale =
    1 /
    Math.max(
      (rotate ? embedded.height : embedded.width) / box.width,
      (rotate ? embedded.width : embedded.height) / box.height
    );
  const dims = embedded.scale(Math.min(1, scale) * 0.96);

  const opts: PDFPageDrawPageOptions = {
    ...dims,
    x: box.x + (box.width - (rotate ? dims.height : dims.width)) / 2,
    y: box.y + (box.height - (rotate ? dims.width : dims.height)) / 2,
  };
  if (rotate) opts.rotate = degrees(90);

  page.drawPage(embedded, opts);
}

export async function exportInvoices(
  items: InvoiceItem[],
  layout: InvoiceLayout = "A4-2"
) {
  const usable = items.filter((item) => item.invoiceId);
  if (!usable.length) throw new Error("没有可导出的发票（缺少发票号码）");

  if (layout === "original") {
    const sourcePdf = await PDFDocument.create();
    for (const item of usable) {
      const source = await PDFDocument.load(await item.file.arrayBuffer());
      const pages = await sourcePdf.copyPages(source, source.getPageIndices());
      pages.forEach((pdfPage) => sourcePdf.addPage(pdfPage));
    }
    return await sourcePdf.save();
  }

  const mergedPdf = await PDFDocument.create();
  const embeddedPages: PDFEmbeddedPage[] = [];
  for (const item of usable) {
    const source = await PDFDocument.load(await item.file.arrayBuffer());
    const indices = source.getPageIndices();
    const embedded = await mergedPdf.embedPdf(source, indices);
    embeddedPages.push(...embedded);
  }

  const rows = LAYOUT_ROWS[layout];
  const cols = LAYOUT_COLS[layout];
  const perPage = rows * cols;
  const padding = layout === "A4-4" ? 16 : 24;
  const gap = layout === "A4-4" ? 12 : 0;
  const pageSize: [number, number] =
    layout === "A4-4" ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
  let page!: PDFPage;

  for (let i = 0; i < embeddedPages.length; i++) {
    const slot = i % perPage;

    if (slot === 0) {
      page = mergedPdf.addPage(pageSize);
      const { width, height } = page.getSize();
      const dashColor = rgb(0.75, 0.78, 0.83);
      if (layout === "A4-2" || layout === "A4-4") {
        page.drawLine({
          start: { x: 0, y: height / 2 },
          end: { x: width, y: height / 2 },
          thickness: 0.8,
          dashArray: [5, 8],
          color: dashColor,
        });
      }
      if (layout === "A4-4") {
        page.drawLine({
          start: { x: width / 2, y: 0 },
          end: { x: width / 2, y: height },
          thickness: 0.8,
          dashArray: [5, 8],
          color: dashColor,
        });
      }
    }

    const { width: pageWidth, height: pageHeight } = page.getSize();
    const cellWidth = (pageWidth - padding * 2 - gap * (cols - 1)) / cols;
    const cellHeight = (pageHeight - padding * 2 - gap * (rows - 1)) / rows;
    const row = Math.floor(slot / cols);
    const col = slot % cols;

    drawEmbeddedPage(page, embeddedPages[i], {
      x: padding + col * (cellWidth + gap),
      y: pageHeight - padding - (row + 1) * cellHeight - row * gap,
      width: cellWidth,
      height: cellHeight,
    });
  }

  return await mergedPdf.save();
}

function escapeCsvCell(value: string | number | undefined): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildInvoiceCsv(items: InvoiceItem[]) {
  const rows = [
    ["序号", "类型", "开票日期", "金额", "发票号码", "付款方", "收款方", "文件名", "备注"],
    ...items.map((item, index) => [
      index + 1,
      item.type,
      formatDate(item.time),
      Number.isNaN(item.amount) ? "" : item.amount.toFixed(2),
      item.invoiceId,
      item.payer,
      item.receivingCompany,
      item.file.name,
      item.warnings?.join("；") || "",
    ]),
  ];
  return "\uFEFF" + rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
