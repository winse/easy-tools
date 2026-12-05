import { PDFDocument, PDFImage, PageSizes, degrees } from "pdf-lib";
import {
  ImageFile,
  ImageQuality,
  Margin,
  Orientation,
  PageSize,
} from "../../features/image-to-pdf/imageToPdfSlice";

const MARGIN_POINTS: Record<Margin, number> = {
  宽边距: 48,
  窄边距: 24,
  无边距: 0,
};

const QUALITY_CONFIG: Record<ImageQuality, { maxEdge: number; jpegQuality: number; forceJpeg: boolean }> = {
  原图: { maxEdge: Infinity, jpegQuality: 0.92, forceJpeg: false },
  清晰: { maxEdge: 2000, jpegQuality: 0.82, forceJpeg: true },
  紧凑: { maxEdge: 1280, jpegQuality: 0.68, forceJpeg: true },
};

function isTransparentFormat(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  if (mime === "image/png" || mime === "image/webp" || mime === "image/gif") {
    return true;
  }
  return /\.(png|webp|gif)$/i.test(file.name);
}

async function normalizeImageViaCanvas(
  file: File,
  quality: ImageQuality
): Promise<{ bytes: ArrayBuffer; format: "png" | "jpg" } | null> {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const preset = QUALITY_CONFIG[quality] || QUALITY_CONFIG["原图"];

  const drawScaled = (source: CanvasImageSource, srcW: number, srcH: number) => {
    const maxDim = Math.max(srcW, srcH);
    const scale = maxDim > preset.maxEdge ? preset.maxEdge / maxDim : 1;
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));
    canvas.width = width;
    canvas.height = height;
    if (preset.forceJpeg || !isTransparentFormat(file)) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(source, 0, 0, width, height);
  };

  try {
    if (typeof createImageBitmap === "function") {
      const bitmap = await createImageBitmap(file);
      try {
        drawScaled(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    } else if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`无法加载图片：${file.name}`));
          el.src = url;
        });
        drawScaled(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      } finally {
        URL.revokeObjectURL(url);
      }
    } else {
      return null;
    }

    const usePng = !preset.forceJpeg && isTransparentFormat(file);
    const mime = usePng ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, usePng ? undefined : preset.jpegQuality)
    );
    if (!blob) return null;

    return {
      bytes: await blob.arrayBuffer(),
      format: usePng ? "png" : "jpg",
    };
  } catch {
    return null;
  }
}

async function embedImage(
  pdfDoc: PDFDocument,
  file: File,
  quality: ImageQuality
): Promise<PDFImage> {
  const normalized = await normalizeImageViaCanvas(file, quality);
  if (normalized) {
    return normalized.format === "png"
      ? await pdfDoc.embedPng(normalized.bytes)
      : await pdfDoc.embedJpg(normalized.bytes);
  }

  const data = await file.arrayBuffer();
  try {
    return await pdfDoc.embedPng(data);
  } catch {
    return await pdfDoc.embedJpg(data);
  }
}

function pageDimensions(_pageSize: PageSize, orientation: Orientation): [number, number] {
  const [width, height] = PageSizes.A4;
  return orientation === "横向" ? [height, width] : [width, height];
}

export interface Placement {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
}

/**
 * 计算图片在页面中的落位。
 * 预览使用 CSS 顺时针旋转（90°/180°/270°），而 pdf-lib 的 rotate 为以左下角 (x, y)
 * 为锚点的逆时针旋转。这里将顺时针角度转换为 pdf-lib 的逆时针角度，并反推锚点以保证居中不裁切。
 */
export function placeImage(
  image: { width: number; height: number },
  rotation: number,
  box: { x: number; y: number; width: number; height: number }
): Placement {
  const normalizedRotation = ((rotation % 360) + 360) % 360;
  const swapped = normalizedRotation % 180 !== 0;
  const rotatedWidth = swapped ? image.height : image.width;
  const rotatedHeight = swapped ? image.width : image.height;
  const scale = Math.min(box.width / rotatedWidth, box.height / rotatedHeight);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  switch (normalizedRotation) {
    case 90:
      // 顺时针 90° 等价于逆时针 270° (-90°)
      return {
        x: centerX - drawHeight / 2,
        y: centerY + drawWidth / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 270,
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
      // 顺时针 270° 等价于逆时针 90°
      return {
        x: centerX + drawHeight / 2,
        y: centerY - drawWidth / 2,
        width: drawWidth,
        height: drawHeight,
        rotate: 90,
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
  margin: Margin = "窄边距",
  quality: ImageQuality = "原图"
) {
  if (!items.length) throw new Error("请先添加图片");

  const marginValue = MARGIN_POINTS[margin] ?? 24;
  const pdfDoc = await PDFDocument.create();

  for (const item of items) {
    const image = await embedImage(pdfDoc, item.file, quality);
    const normalizedRotation = ((item.rotation % 360) + 360) % 360;
    const swapped = normalizedRotation % 180 !== 0;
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
    const placed = placeImage(image, normalizedRotation, box);

    page.drawImage(image, {
      x: placed.x,
      y: placed.y,
      width: placed.width,
      height: placed.height,
      rotate: placed.rotate ? degrees(placed.rotate) : undefined,
    });
  }

  return await pdfDoc.save();
}

export function fileNameFor(item: ImageFile, index: number) {
  const base = item.file.name.replace(/\.[^.]+$/, "");
  return `${String(index + 1).padStart(2, "0")}-${base}.pdf`;
}
