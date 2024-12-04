import { degrees, PDFDocument, PDFPage, PDFPageDrawPageOptions, rgb, RotationTypes } from "pdf-lib";
import { InvoiceItem } from "../../features/invoice/invoiceSlice";


export async function combinePdfs(items: InvoiceItem[]) {
    // 将PDF文件添加到合并的PDF文档中
    //   const pdf = await PDFDocument.load(fileContents);
    //   const copiedPages = await mergedPdf.copyPages( pdf, pdf.getPageIndices() ); // range(2, 3));
    //   copiedPages.forEach((page) => {
    //     mergedPdf.addPage(page);
    //   });

    return exportPdfs(items, 1, 1, false);
}

export async function exportInvoice(items: InvoiceItem[]) {
    // return exportPdfs(items, 2, 1);
    return exportPdfs(items, 2, 2, true);
    // return exportPdfs(items, 4, 2, false);
}

async function exportPdfs(
    items: InvoiceItem[],
    rows: number = 1, // 行必须偶数，这样才好切
    cols: number = 1,
    rotate: boolean = false,
) {
    const mergedPdf = await PDFDocument.create();

    function newPage() {
        page = mergedPdf.addPage();

        if (rows > 1) {
            const { width: pageWidth, height: pageHeight /* A4的高 */ } = page!.getSize();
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

        return page;
    }

    const invoiceNumOnePage = rows * cols;

    const leftPadding = 25;
    const padding = leftPadding + 5 // 用于左右空格

    // 遍历选择的每个文件
    let page: PDFPage;
    for (let i = 0, validPageNum = 0; i < items.length; i++) {
        let { file, invoiceId } = items[i];
        if (!invoiceId) {
            console.error("no invoiceId", items[i]);
            continue;
        }

        const fileContents = await file.arrayBuffer();

        let j = (validPageNum++) % invoiceNumOnePage;
        if (j === 0) {
            page = newPage();
        }

        const { width: pageWidth, height: pageHeight } = page!.getSize();
        const cellWidth = (pageWidth - padding) / cols; // 每格的宽, 
        const cellHeight = pageHeight / rows; // 每格的高

        const [ep] = await mergedPdf.embedPdf(fileContents);

        let opts: PDFPageDrawPageOptions;
        if (rotate) {
            const scaler = 1 / Math.max(ep.height / cellWidth, ep.width / cellHeight);  // 旋转后宽高换了
            const dims = ep.scale(Math.min(1, scaler) * 0.95); // 缩小一点

            const row = Math.floor(j / cols);
            const col = j % cols;

            // 坐标算左下角, 原点在页面的左下角就是数学上的坐标系
            // 从结果往前推。左下角要转到目标为止，那么就要往右边多移动一格
            opts = {
                ...dims,
                x: leftPadding + cellWidth * (col + 1),
                y: pageHeight - (cellHeight * row + cellHeight - (cellHeight - dims.width) / 2),
                rotate: degrees(90),
            };

        } else {
            const scaler = 1 / Math.max(ep.height / cellHeight, ep.width / cellWidth); // 适配格子尺寸
            const dims = ep.scale(Math.min(1, scaler) * 0.95); // 缩小一点

            // 坐标算左下角, 原点在页面的左下角就是数学上的坐标系
            const currentRow = Math.floor(j / cols);
            const currentCol = j % cols;
            opts = {
                ...dims,
                x: leftPadding + cellWidth * currentCol,
                y: pageHeight - (cellHeight * currentRow + cellHeight - (cellHeight - dims.height) / 2),
            };
        }

        // console.log(opts);
        page!.drawPage(ep, opts);
    }

    return await mergedPdf.save();
}