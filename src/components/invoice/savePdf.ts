import { PDFDocument, PDFPage, rgb } from "pdf-lib";
import { InvoiceItem } from "../../features/invoice/invoiceSlice";

export async function exportInvoice(items: InvoiceItem[]) {
    const mergedPdf = await PDFDocument.create();

    // 遍历选择的每个文件
    let page: PDFPage;
    for (let i = 0, validPageNum = 0; i < items.length; i++) {
        let { file, invoiceId } = items[i];
        if (!invoiceId) {
            console.warn("no invoiceId", items[i]);
            continue;
        }

        const fileContents = await file.arrayBuffer();

        // 将PDF文件添加到合并的PDF文档中
        //   const pdf = await PDFDocument.load(fileContents);
        //   const copiedPages = await mergedPdf.copyPages( pdf, pdf.getPageIndices() ); // range(2, 3));
        //   copiedPages.forEach((page) => {
        //     mergedPdf.addPage(page);
        //   });

        const invoiceNumOnePage = 2;

        let j = (validPageNum++) % invoiceNumOnePage; // 当前页第几张发票
        if (j === 0) {
            page = mergedPdf.addPage()
        }

        const { width: pageWidth, height: pageHeight/** A4的高 */ } = page!.getSize();
        const invoiceWidth = pageWidth;
        const invoiceHeight = pageHeight / 2;

        const [ep] = await mergedPdf.embedPdf(fileContents)
        // const dims = ep.scale(1 / invoiceNumOnePage)
        // const dims = ep.scale(Math.min(1, invoiceWidth/ep.width)*0.985) // 缩小一点
        const scaler = 1 / Math.max(ep.height / invoiceHeight, ep.width / invoiceWidth);
        const dims = ep.scale(Math.min(1, scaler) * 0.985) // 缩小一点

        // Draw the JPG image in the center of the page
        let opts = {
            ...dims,
            // x: (j % invoiceNumOnePage) * (dims.width - 20) - 5,
            // y: page!.getHeight() - Math.floor(j / invoiceNumOnePage) * (dims.height + 5) - dims.height,
            x: pageWidth - dims.width - (pageWidth - dims.width) / 2, // 靠右
            y: pageHeight / (j + 1) - dims.height - (pageHeight / invoiceNumOnePage - dims.height) / 2,
        }
        //如果当前高度足
        console.log(opts)
        page!.drawPage(ep, opts)

        // Draw a dashed line in the center of the page
        page!.drawLine({
            start: { x: 0, y: pageHeight / 2 },
            end: { x: pageWidth, y: pageHeight / 2 },
            thickness: 1,
            dashArray: [5, 10],
            color: rgb(0, 0, 0), // Black color
            opacity: 0.5,
        });

    }

    return await mergedPdf.save();
}