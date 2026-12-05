/**
 * @jest-environment node
 */
jest.mock("pdfjs-dist/webpack.mjs", () => ({ getDocument: jest.fn() }), {
  virtual: true,
});

import moment from "moment";
import { parseInvoiceLines } from "./fetchData";
import invoiceReducer, { actions, InvoiceItem, InvoiceState } from "./invoiceSlice";

describe("parseInvoiceLines", () => {
  test("does not truncate company names containing 名 or 称", () => {
    const lines = [
      ["发票号码：", "24112000000123456789"],
      ["开票日期：", "2025年03月15日"],
      ["购买方名称：名创优品（广州）有限责任公司", "销售方名称：大名科技有限公司"],
      ["*生活服务*餐饮费"],
      ["价税合计（大写）壹佰元零伍角", "（小写）", "￥100.50"],
    ];

    const parsed = parseInvoiceLines(lines, 1);
    expect(parsed.invoiceId).toBe("24112000000123456789");
    expect(parsed.time.format("YYYY-MM-DD")).toBe("2025-03-15");
    expect(parsed.payer).toBe("名创优品（广州）有限责任公司");
    expect(parsed.receivingCompany).toBe("大名科技有限公司");
    expect(parsed.type).toBe("生活服务");
    expect(parsed.amount).toBe(100.5);
    expect(parsed.warnings).toEqual([]);
  });

  test("handles company name followed by tax ID and negative credit invoice amount", () => {
    const lines = [
      ["发票号码:87654321"],
      ["开票日期:2025-04-01"],
      ["名称:北京称心科技有限公司纳税人识别号:91110000123456789X"],
      ["名称:上海名扬商贸有限公司统一社会信用代码:91310000987654321A"],
      ["价税合计(大写)负伍拾元整(小写)¥-50.00"],
    ];

    const parsed = parseInvoiceLines(lines, 1);
    expect(parsed.payer).toBe("北京称心科技有限公司");
    expect(parsed.receivingCompany).toBe("上海名扬商贸有限公司");
    expect(parsed.amount).toBe(-50);
  });

  test("warns when PDF has no text layer (scanned PDF)", () => {
    const parsed = parseInvoiceLines([], 1);
    expect(parsed.warnings).toContain("未检测到文字层（可能是扫描件或图片版 PDF）");
  });
});

describe("invoiceSlice AMOUNT sorting with NaN", () => {
  const makeInvoice = (id: string, amount: number): InvoiceItem => ({
    id,
    file: { name: `${id}.pdf`, type: "application/pdf", size: 1, lastModified: 0 } as File,
    type: "其他",
    time: moment("2025-01-01"),
    invoiceId: id,
    amount,
  });

  test("keeps NaN amounts at the end in both ASC and DESC order", () => {
    const state: InvoiceState = {
      items: [makeInvoice("nan1", NaN), makeInvoice("b", 200), makeInvoice("a", 50)],
      selectedItems: [],
      sortOrder: "ASC",
      pending: false,
      errors: [],
    };

    const asc = invoiceReducer(state, actions.sortBy("AMOUNT"));
    expect(asc.items.map((i) => i.id)).toEqual(["a", "b", "nan1"]);

    const desc = invoiceReducer(asc, actions.sortOrder("DESC"));
    expect(desc.items.map((i) => i.id)).toEqual(["b", "a", "nan1"]);
  });
});
