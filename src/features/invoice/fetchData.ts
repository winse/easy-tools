import { createAsyncThunk } from "@reduxjs/toolkit";

import * as pdfjsLib from 'pdfjs-dist/webpack.mjs';
import { PDFDocumentLoadingTask } from "pdfjs-dist";

import { PDFDocument } from "pdf-lib";
import { AppDispatch } from "../../app/store";
import { InvoiceItem } from "./invoiceSlice";
import { TextItem } from "pdfjs-dist/types/src/display/api";
import moment from "moment";

function readFileAsync(file: File | Blob) {
  return new Promise((resolve, reject) => {
    let reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result);
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

async function parseFile(file: File): Promise<InvoiceItem> {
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

  let sortedLines = [];
  for (let y of Object.keys(lines).map(y => Number(y)).sort((a, b) => a - b).reverse()) {
    sortedLines.push(lines[y]);
  }
  console.log(sortedLines);

  let time,
    amount = 0,
    payer: string = "",
    receivingCompany: string = "";
  for (let words of sortedLines) {
    let line = words.join("");
    if (/价税合计[(（]大写[)）]/.test(line) && /[(（]小写[)）]/.test(line)) {
      amount = Number(words.slice(-1).join("").replace(/[^0-9.]/ig, "")); // ¥10.85
    }
    if (/开票日期[:：]/.test(line)) {
      time = words.slice(-6).join(""); // 2023年11月13日
    }
    if (/名称[:：]/.test(line)) {
      if (payer) {
        receivingCompany = words[2];
      } else {
        payer = words[2];
      }
    }
  }

  console.log(file, time, amount, payer, receivingCompany);
  return {
    file,
    type: "",
    time: moment(time, 'YYYY年MM月DD日'),
    amount,
    payer,
    receivingCompany,
  }
}

export const newFilesData = createAsyncThunk<InvoiceItem[], File[], { dispatch: AppDispatch }>(
  'fetch/newFilesData',
  async (data, thunkAPI) => {
    const dispatch = thunkAPI.dispatch;
    const files: File[] = data;

    const items: InvoiceItem[] = [];
    for (let file of files) {
      try {
        items.push(await parseFile(file));
      } catch (e) {
        console.log("解析报错：", e);
        alert(e);
      }
    }

    return items;
  }
);
