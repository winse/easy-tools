import { createAsyncThunk } from "@reduxjs/toolkit";

import * as pdfjsLib from 'pdfjs-dist/webpack.mjs';
import { PDFDocumentLoadingTask } from "pdfjs-dist";

import { PDFDocument } from "pdf-lib";
import { AppDispatch } from "../../app/store";
import { InvoiceItem } from "./invoiceSlice";
import { TextItem } from "pdfjs-dist/types/src/display/api";

function readFileAsync(file: File|Blob) {
  return new Promise((resolve, reject) => {
    let reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result);
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

export const newFilesData = createAsyncThunk<InvoiceItem[], File[], { dispatch: AppDispatch }>(
  'fetch/newFilesData',
  async (data, thunkAPI) => {
    const dispatch = thunkAPI.dispatch;
    const files: File[] = data;

    const items: InvoiceItem[] = [];
    for (let file of files) {
      const pdfBuffer = await file.arrayBuffer();

      let task: PDFDocumentLoadingTask = pdfjsLib.getDocument({
        data: pdfBuffer,
        cMapPacked: true,
        cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.2.228/cmaps/',
      });
      let pdfDoc = await task.promise;

      let lines: Record<number, string[]> = {};
      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();

        const textItems = textContent.items
          .map(item => item as TextItem)
          .filter(item => item.str.trim() !== "")
          .sort((t1, t2) => {
            let delta;
            delta = -(t1.transform[5] - t2.transform[5]); // 坐标原点在左下角
            if (Math.abs(delta) < 5) { // 接受差距误差
              delta = t1.transform[4] - t2.transform[4];
            }
            return delta;
          });

        let y0 = -1;
        for (let text of textItems) {
          let [a, b, c, d, x, y] = text.transform;
          y = Math.round(y);
          if (Math.abs(y0 - y) > 5) {
            y0 = y;
          }

          if (!lines[y0]) {
            lines[y0] = [];
          } 
          lines[y0].push(text.str);
        }
      }

      console.log(lines);
      for (let y of Object.keys(lines).map(y => Number(y)).sort((a,b) => a-b).reverse()) {
        console.log(lines[y]);
      }
      items.push({
        file,
        type: "",
        time: new Date(),
        amount: 0,
        // payer:,
        // receivingCompany:,
      });
    }

    return items;
  }
);
