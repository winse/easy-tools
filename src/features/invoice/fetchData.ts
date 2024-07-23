import { createAsyncThunk } from "@reduxjs/toolkit";

import * as pdfjsLib from 'pdfjs-dist/webpack.mjs';
import { PDFDocumentLoadingTask } from "pdfjs-dist";

import { PDFDocument } from "pdf-lib";
import { AppDispatch } from "../../app/store";
import { InvoiceItem, InvoiceStatus } from "./invoiceSlice";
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

    console.log(textContent.items);
    // 排序
    const textItems = textContent.items
      .map(item => item as TextItem)
      .filter(item => item.str.trim() !== "")
      .sort((t1, t2) => {
        let delta;
        delta = -(t1.transform[5] - t2.transform[5]); // 坐标原点在左下角
        if (Math.abs(delta) < 5) { // 上下接受差距误差， 神奇数字 这个最合适
          delta = t1.transform[4] - t2.transform[4];
        }
        return delta;
      });

    // console.log(textItems);
    // 同一行
    let y0 = -1;
    for (let text of textItems) {
      let [a, b, c, d, x, y] = text.transform;
      y = Math.round(y);
      if (Math.abs(y0 - y) > 9) {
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

  let invoiceId: string = undefined;
  let time,
    type = "其他",
    amount: number = NaN,
    payer: string = "",
    receivingCompany: string = "";
  for (let words of sortedLines) {
    let line = words.join("").replaceAll(" ", "");

    if (line.startsWith("*")) {
      let typeEndIndex = line.indexOf("*", 1);
      if (typeEndIndex > 0) {
        type = line.substring(1, typeEndIndex);
      }
    }

    if (/价税合计[(（]大写[)）]/.test(line) && /[(（]小写[)）]/.test(line)) {
      amount = Number(words.slice(-1).join("").replace(/[^0-9.]/ig, "")); // ¥10.85
    }

    if (/开票日期[:：]/.test(line)) {
      let index = line.indexOf("开票日期");
      let targetIndex = index + 5;
      time = line.substring(targetIndex, targetIndex + 11); // 2023年11月13日
    }
    if (/发票号码[:：]/.test(line)) {
      let index = line.indexOf("发票号码");
      let targetIndex = index + 5;
      invoiceId = line.substring(targetIndex); // 直接到结尾就行 

      let i = 0;
      for (; i < words.length; i++) {
        if (index === -1) {
          break;
        }

        let word = words[i];
        // if (word.includes("发票号码")) {
        //   break;
        // }
        if (invoiceId.startsWith(word)) {
          break;
        }
      }
      let idLen = words[i]?.length; // 59571249
      invoiceId = invoiceId.substring(0, idLen);
    }

    if (/名称[:：]/.test(line)) {
      let currentPosition = 0;
      let i = 0;

      // 处理两个名称都在一行
      outer: for (; i < words.length; i++) {
        let index = line.indexOf("名称", currentPosition);
        if (index === -1) {
          break;
        }

        let targetIndex = index + 3;

        let targetWord: string = "";
        for (; i < words.length; i++) {
          let word = words[i];
          let maybeStartPos = targetIndex - currentPosition;

          currentPosition += word.length;

          if (word.includes("名称") && word.indexOf("名称") !== 0) { // 处理  店铺名称:  的情况，如果是发票主体 名称 两个字是单独并且打头的！
            continue outer;
          }

          if (currentPosition > targetIndex) {
            targetWord = word.substring(maybeStartPos); // 处理  称：xxx公司  主体被识别到一起的情况
            break;
          }
        }

        if (payer) {
          receivingCompany = targetWord;
        } else {
          payer = targetWord;
        }
      }
    }

  }

  // console.log(file, time, amount, payer, receivingCompany);
  return {
    file,
    type,
    time: moment(time, 'YYYY年MM月DD日'),
    invoiceId,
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
