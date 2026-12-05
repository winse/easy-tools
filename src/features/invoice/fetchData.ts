import { createAsyncThunk } from "@reduxjs/toolkit";

import * as pdfjsLib from "pdfjs-dist/webpack.mjs";
import { PDFDocumentLoadingTask } from "pdfjs-dist";

import moment from "moment";
import { v4 as uuidv4 } from "uuid";
import { AppDispatch } from "../../app/store";
import { actions, InvoiceItem } from "./invoiceSlice";
import { TextItem } from "pdfjs-dist/types/src/display/api";

const parseDate = (value: string) => {
  const match = value.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
  if (match) {
    return moment(`${match[1]}-${match[2]}-${match[3]}`, "YYYY-MM-DD");
  }
  const digits = value.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  return digits ? moment(`${digits[1]}-${digits[2]}-${digits[3]}`, "YYYY-MM-DD") : moment.invalid();
};

export function buildLines(items: TextItem[]) {
  const sorted = items
    .filter((item) => item.str.trim() !== "")
    .sort((t1, t2) => {
      let delta = -(t1.transform[5] - t2.transform[5]);
      if (Math.abs(delta) < 5) {
        delta = t1.transform[4] - t2.transform[4];
      }
      return delta;
    });

  const lines: Record<number, string[]> = {};
  let y0 = -1;
  for (const text of sorted) {
    const y = Math.round(text.transform[5]);
    if (Math.abs(y0 - y) > 9) y0 = y;
    if (!lines[y0]) lines[y0] = [];
    lines[y0].push(text.str);
  }

  return Object.keys(lines)
    .map(Number)
    .sort((a, b) => b - a)
    .map((y) => lines[y]);
}

export interface ParsedInvoiceFields {
  type: string;
  time: moment.Moment;
  invoiceId: string;
  amount: number;
  payer: string;
  receivingCompany: string;
  warnings: string[];
}

export function parseInvoiceLines(allLines: string[][], numPages = 1): ParsedInvoiceFields {
  const warnings: string[] = [];
  if (numPages > 1) {
    warnings.push(`多页发票（${numPages} 页）`);
  }
  if (allLines.length === 0) {
    warnings.push("未检测到文字层（可能是扫描件或图片版 PDF）");
  }

  let invoiceId = "";
  let type = "其他";
  let amount = NaN;
  let time = moment.invalid();
  let payer = "";
  let receivingCompany = "";

  for (const words of allLines) {
    const line = words.join("").replace(/\s/g, "");

    if (type === "其他") {
      const typeMatch = line.match(/^\*([^*]{1,40})\*/);
      if (typeMatch?.[1]) {
        type = typeMatch[1];
      }
    }

    if (/价税合计[(（]大写[)）]/.test(line) && /[(（]小写[)）]/.test(line)) {
      const amountMatch = line.match(/[(（]小写[)）][^0-9-]*[¥￥]?(-?\d+(?:\.\d{1,2})?)/);
      if (amountMatch?.[1]) {
        amount = Number(amountMatch[1]);
      } else {
        for (let i = words.length - 1; i >= 0; i--) {
          const token = words[i].replace(/[^0-9.-]/g, "");
          if (/^-?\d+(?:\.\d{1,2})?$/.test(token)) {
            amount = Number(token);
            break;
          }
        }
      }
    }

    if (/开票日期[:：]/.test(line)) {
      const dateMatch = line.match(/开票日期[:：](.+)/);
      if (dateMatch?.[1]) {
        time = parseDate(dateMatch[1]);
      }
    }

    if (/发票号码[:：]/.test(line)) {
      const idMatch = line.match(/发票号码[:：](.+)/);
      const value = idMatch?.[1] || "";
      invoiceId = value.match(/\d{8,20}/)?.[0] || value.slice(0, 20);
    }

    if (/名称[:：]/.test(line)) {
      const matches = line.matchAll(
        /名称[:：](.+?)(?=(?:购买方|销售方)?名称[:：]|纳税人识别号|统一社会信用代码|地址[、,]?电话|开户行|密码区|销售方|购买方|$)/g
      );
      const names = Array.from(matches, (match) => match[1].trim()).filter(Boolean);
      for (const name of names) {
        if (!payer) payer = name;
        else if (!receivingCompany) receivingCompany = name;
      }
    }
  }

  if (!invoiceId) warnings.push("未识别发票号码");
  if (!Number.isFinite(amount)) warnings.push("未识别金额");
  if (!time.isValid()) warnings.push("未识别开票日期");
  if (!payer || !receivingCompany) warnings.push("购销方信息不完整");

  return {
    type,
    time,
    invoiceId,
    amount: Number.isFinite(amount) ? amount : NaN,
    payer,
    receivingCompany,
    warnings,
  };
}

function getLocalCMapUrl(): string {
  const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
  return `${base}/cmaps/`;
}

async function parseFile(file: File): Promise<InvoiceItem> {
  const pdfBuffer = await file.arrayBuffer();
  const task: PDFDocumentLoadingTask = pdfjsLib.getDocument({
    data: pdfBuffer,
    cMapPacked: true,
    cMapUrl: getLocalCMapUrl(),
  });
  const pdfDoc = await task.promise;

  try {
    const allLines: string[][] = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      allLines.push(...buildLines(textContent.items as TextItem[]));
    }

    const parsed = parseInvoiceLines(allLines, pdfDoc.numPages);

    return {
      id: uuidv4(),
      file,
      type: parsed.type,
      time: parsed.time.isValid() ? parsed.time : moment(file.lastModified),
      invoiceId: parsed.invoiceId,
      amount: parsed.amount,
      payer: parsed.payer,
      receivingCompany: parsed.receivingCompany,
      warnings: parsed.warnings,
    };
  } finally {
    await pdfDoc.destroy();
  }
}

export interface NewFilesResult {
  items: InvoiceItem[];
  errors: string[];
}

const PARSE_CONCURRENCY = 4;

export const newFilesData = createAsyncThunk<
  NewFilesResult,
  File[],
  { dispatch: AppDispatch }
>("fetch/newFilesData", async (files, { dispatch }) => {
  const results: Array<InvoiceItem | null> = new Array(files.length).fill(null);
  const errors: string[] = [];
  let cursor = 0;
  let done = 0;

  dispatch(actions.setProgress({ done: 0, total: files.length }));

  const worker = async () => {
    while (cursor < files.length) {
      const index = cursor++;
      const file = files[index];
      try {
        results[index] = await parseFile(file);
      } catch (error) {
        errors.push(
          `${file.name}：${error instanceof Error ? error.message : "解析失败"}`
        );
      } finally {
        done += 1;
        dispatch(actions.setProgress({ done, total: files.length }));
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(PARSE_CONCURRENCY, files.length) },
    () => worker()
  );
  await Promise.all(workers);

  return {
    items: results.filter((item): item is InvoiceItem => item !== null),
    errors,
  };
});
