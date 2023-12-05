import FileSaver from "file-saver";
import { PDFDocument, PageSizes, StandardFonts } from "pdf-lib";
import {
  Orientation,
  PageSize,
} from "../../features/image-to-pdf/imageToPdfSlice";

export async function createPdf(
  files: File[],
  pageSize: PageSize = "A4",
  orientation: Orientation = "纵向"
) {
  const pdfDoc = await PDFDocument.create();
  const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);

  // const page = pdfDoc.addPage();
  // const { width, height } = page.getSize();
  // const fontSize = 30;
  // page.drawText("Creating PDFs in JavaScript is awesome!", {
  //   x: 50,
  //   y: height - 4 * fontSize,
  //   size: fontSize,
  //   font: timesRomanFont,
  //   color: rgb(0, 0.53, 0.71),
  // });

  for (const file of files) {
    const data = await new Promise<ArrayBuffer>((resolve, reject) => {
      const rd = new FileReader();
      rd.readAsArrayBuffer(file);
      rd.onloadend = function (e) {
        resolve(this.result as ArrayBuffer);
      };
    });

    let jpgImage;
    try {
      jpgImage = await pdfDoc.embedPng(data);
    } catch(e) {
      jpgImage = await pdfDoc.embedJpg(data);
    }

    let [w, h] =
      pageSize === "A4" ? PageSizes.A4 : [jpgImage.width, jpgImage.height];
    if (orientation === "横向") {
      [h, w] = [w, h];
    }
    const page = pdfDoc.addPage([w, h]);

    const { width, height } = page.getSize();

    const scale = Math.min(width / jpgImage.width, height / jpgImage.height);
    const jpgDims = jpgImage.scale(scale);
    page.drawImage(jpgImage, {
      x: (width - jpgDims.width) / 2,
      y: (height - jpgDims.height) / 2,
      width: jpgDims.width,
      height: jpgDims.height,
      // rotate: degrees(30),
      // opacity: 0.75,
    });
  }

  return await pdfDoc.save();
}
