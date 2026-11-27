import { PDFDocument, PageSizes, StandardFonts, rgb, degrees } from "pdf-lib";
import {
  ImageFile,
  Margin,
  Orientation,
  PageSize,
} from "../../features/image-to-pdf/imageToPdfSlice";

const MARGIN_POINTS: Record<Margin, number> = {
  宽边距: 48,
  窄边距: 24,
  无边距: 0,
};

async function embedImage(pdfDoc: PDFDocument, file: File) {
  const data = await file.arrayBuffer();
  try {
    return await pdfDoc.embedPng(data);
  } catch {
    return await pdfDoc.embedJpg(data);
  }
}

function pageDimensions(pageSize: PageSize, orientation: Orientation): [number, number] {
  const [width, height] = PageSizes.A4;
  return orientation === "横向" ? [height, width] : [width, height];
}

interface Placement {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
}

/**
 * 计算图片在页面中的落位。
 * pdf-lib 的 rotate 以图片左下角 (x, y) 为中心逆时针旋转，
 * 因此这里按旋转后的包围盒反推锚点，保证图片居中且不被裁切。
 */
function placeImage(
  image: { width: number; height: number },
  rotation: number,
  box: { x: number; y: number; width: number; height: number }
): Placement {
  const swapped = rotation % 180 !== 0;
  const rotatedWidth = swapped ? image.height : image.width;
  const rotatedHeight = swapped ? image.width : image.height;
  const scale = Math.min(box.width / rotatedWidth, box.height / rotatedHeight);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  switch (rotation) {
    case 90:
      return {
        x: centerX + drawHeight / 2,
        y: centerY - drawWidth / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 90,
      };
    case 180:
      return {
        x: centerX + drawWidth / 2,
        y: centerY + drawHeight / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 180,
      };
    case 270:
      return {
        x: centerX - drawHeight / 2,
        y: centerY + drawWidth / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 270,
      };
    default:
      return {
        x: centerX - drawWidth / 2,
        y: centerY - drawHeight / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 0,
      };
  }
}

export async function createPdf(
  items: ImageFile[],
  pageSize: PageSize = "A4",
  orientation: Orientation = "纵向",
  margin: Margin = "窄边距"
) {
  if (!items.length) throw new Error("请先添加图片");

  const marginValue = MARGIN_POINTS[margin] ?? 24;
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const item of items) {
    const image = await embedImage(pdfDoc, item.file);
    const swapped = item.rotation % 180 !== 0;
    const naturalWidth = swapped ? image.height : image.width;
    const naturalHeight = swapped ? image.width : image.height;

    let pageWidth: number;
    let pageHeight: number;
    if (pageSize === "原图尺寸") {
      pageWidth = naturalWidth + marginValue * 2;
      pageHeight = naturalHeight + marginValue * 2;
    } else {
      [pageWidth, pageHeight] = pageDimensions(pageSize, orientation);
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const box = {
      x: marginValue,
      y: marginValue,
      width: Math.max(1, pageWidth - marginValue * 2),
      height: Math.max(1, pageHeight - marginValue * 2),
    };
    const placed = placeImage(image, item.rotation, box);

    page.drawImage(image, {
      x: placed.x,
      y: placed.y,
      width: placed.width,
      height: placed.height,
      rotate: placed.rotate ? degrees(placed.rotate) : undefined,
    });

    if (marginValue >= 20) {
      page.drawText(item.file.name, {
        x: marginValue,
        y: 10,
        size: 8,
        font,
        color: rgb(0.6, 0.63, 0.68),
      });
    }
  }

  return await pdfDoc.save();
}

export function fileNameFor(item: ImageFile, index: number) {
  const base = item.file.name.replace(/\.[^.]+$/, "");
  return `${String(index + 1).padStart(2, "0")}-${base}.pdf`;
}
