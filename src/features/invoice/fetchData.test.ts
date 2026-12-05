/**
 * @jest-environment node
 */
jest.mock("pdfjs-dist/webpack.mjs", () => ({ getDocument: jest.fn() }), {
  virtual: true,
});

import moment from "moment";
import { parseInvoiceLines } from "./fetchData";
import invoiceReducer, {
  actions,
  computeInvoiceStatuses,
  InvoiceItem,
  InvoiceState,
  InvoiceStatus,
} from "./invoiceSlice";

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

describe("invoiceSlice", () => {
  const makeInvoice = (
    id: string,
    amount: number,
    overrides: Partial<InvoiceItem> = {}
  ): InvoiceItem => ({
    id,
    file: { name: `${id}.pdf`, type: "application/pdf", size: 100, lastModified: 0 } as File,
    type: "其他",
    time: moment("2025-01-01"),
    invoiceId: id,
    amount,
    ...overrides,
  });

  test("keeps NaN amounts at the end in both ASC and DESC order", () => {
    const state: InvoiceState = {
      items: [makeInvoice("nan1", NaN), makeInvoice("b", 200), makeInvoice("a", 50)],
      selectedItems: [],
      sortOrder: "ASC",
      pending: false,
      errors: [],
      nextOrder: 4,
    };

    const asc = invoiceReducer(state, actions.sortBy("AMOUNT"));
    expect(asc.items.map((i) => i.id)).toEqual(["a", "b", "nan1"]);

    const desc = invoiceReducer(asc, actions.sortOrder("DESC"));
    expect(desc.items.map((i) => i.id)).toEqual(["b", "a", "nan1"]);
  });

  test("computeInvoiceStatuses keeps duplicate detection stable regardless of sort order", () => {
    const first = makeInvoice("1", 100, { invoiceId: "INV-001", addedOrder: 1 });
    const second = makeInvoice("2", 100, { invoiceId: "INV-001", addedOrder: 2 });
    const dupFileA = makeInvoice("3", NaN, {
      invoiceId: "",
      file: { name: "scan.pdf", type: "application/pdf", size: 512, lastModified: 0 } as File,
      addedOrder: 3,
    });
    const dupFileB = makeInvoice("4", NaN, {
      invoiceId: "",
      file: { name: "scan.pdf", type: "application/pdf", size: 512, lastModified: 0 } as File,
      addedOrder: 4,
    });

    // Reverse array order to simulate sorting
    const statuses = computeInvoiceStatuses([dupFileB, second, dupFileA, first]);
    expect(statuses.get("1")).toBeUndefined();
    expect(statuses.get("2")).toBe(InvoiceStatus.duplicate);
    expect(statuses.get("3")).toBe(InvoiceStatus.invalid);
    expect(statuses.get("4")).toBe(InvoiceStatus.duplicate);
  });

  test("updateItem fixes missing fields and recalculates warnings", () => {
    const state: InvoiceState = {
      items: [
        makeInvoice("scan", NaN, {
          invoiceId: "",
          warnings: ["未识别发票号码", "未识别金额", "购销方信息不完整"],
        }),
      ],
      selectedItems: [],
      sortOrder: "ASC",
      pending: false,
      errors: [],
      nextOrder: 2,
    };

    const updated = invoiceReducer(
      state,
      actions.updateItem({
        id: "scan",
        patch: {
          invoiceId: "20250001",
          amount: 88.5,
          payer: "买方公司",
          receivingCompany: "卖方公司",
        },
      })
    );

    expect(updated.items[0].invoiceId).toBe("20250001");
    expect(updated.items[0].amount).toBe(88.5);
    expect(updated.items[0].warnings).toEqual([]);
  });
});
