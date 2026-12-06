import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { newFilesData } from "./fetchData";

export type SortBy = "MODIFIED" | "TYPE" | "AMOUNT";
export type SortOrder = "ASC" | "DESC";

function sort_(items: InvoiceItem[], sortBy?: SortBy, sortOrder?: SortOrder) {
  const files = [...items];
  if (!sortBy) return files;
  const dir = sortOrder === "DESC" ? -1 : 1;

  files.sort((a, b) => {
    switch (sortBy) {
      case "MODIFIED": {
        const aTime = a.time ?? 0;
        const bTime = b.time ?? 0;
        const delta = aTime - bTime;
        return (delta > 0 ? 1 : delta === 0 ? 0 : -1) * dir;
      }
      case "TYPE":
        return a.type.localeCompare(b.type) * dir;
      case "AMOUNT": {
        const aValid = Number.isFinite(a.amount);
        const bValid = Number.isFinite(b.amount);
        if (!aValid && !bValid) return 0;
        if (!aValid) return 1;
        if (!bValid) return -1;
        return (a.amount - b.amount) * dir;
      }
      default:
        return 0;
    }
  });

  return files;
}

export enum InvoiceStatus {
  invalid = "invalid",
  duplicate = "duplicate",
}

export interface InvoiceItem {
  id: string;
  file: File;
  type: string;
  /** 开票日期时间戳（毫秒），null 表示未识别 */
  time: number | null;
  invoiceId: string;
  amount: number;
  payer?: string;
  receivingCompany?: string;
  warnings?: string[];
  addedOrder?: number;
}

export interface InvoiceEditPatch {
  type?: string;
  time?: number | null;
  invoiceId?: string;
  amount?: number;
  payer?: string;
  receivingCompany?: string;
}

export interface InvoiceProgress {
  done: number;
  total: number;
}

export interface InvoiceState {
  items: InvoiceItem[];
  selectedItems: string[];
  sortBy?: SortBy;
  sortOrder?: SortOrder;
  pending: boolean;
  progress?: InvoiceProgress;
  errors: string[];
  notice?: string;
  nextOrder: number;
}

const initialState: InvoiceState = {
  items: [],
  selectedItems: [],
  sortOrder: "ASC",
  pending: false,
  errors: [],
  nextOrder: 1,
};

const getIds = (items: InvoiceItem[]) => items.map((item) => item.id);

/**
 * O(n) 稳定计算每张发票的状态（重复判定以导入先后为准，不随排序变化）。
 */
export function computeInvoiceStatuses(
  items: InvoiceItem[]
): Map<string, InvoiceStatus | undefined> {
  const result = new Map<string, InvoiceStatus | undefined>();
  const ordered = items
    .map((item, idx) => ({ item, order: item.addedOrder ?? idx }))
    .sort((a, b) => a.order - b.order);

  const seenInvoiceIds = new Set<string>();
  const seenFileKeys = new Set<string>();

  for (const { item } of ordered) {
    if (item.invoiceId) {
      if (seenInvoiceIds.has(item.invoiceId)) {
        result.set(item.id, InvoiceStatus.duplicate);
      } else {
        seenInvoiceIds.add(item.invoiceId);
        result.set(item.id, undefined);
      }
    } else {
      const fileKey = `${item.file.name}::${item.file.size}`;
      if (seenFileKeys.has(fileKey)) {
        result.set(item.id, InvoiceStatus.duplicate);
      } else {
        seenFileKeys.add(fileKey);
        result.set(item.id, InvoiceStatus.invalid);
      }
    }
  }

  return result;
}

function rebuildWarnings(item: InvoiceItem): string[] {
  const preserved = (item.warnings || []).filter((w) => w.startsWith("多页发票"));
  if (!item.invoiceId) preserved.push("未识别发票号码");
  if (!Number.isFinite(item.amount)) preserved.push("未识别金额");
  if (item.time === null || !Number.isFinite(item.time)) preserved.push("未识别开票日期");
  if (!item.payer || !item.receivingCompany) preserved.push("购销方信息不完整");
  return preserved;
}

export const invoiceSlice = createSlice({
  name: "invoice",
  initialState,
  reducers: {
    clear: (state) => {
      state.items = [];
      state.selectedItems = [];
      state.errors = [];
      state.notice = undefined;
      state.progress = undefined;
    },
    deleteFile: (state, action: PayloadAction<string[]>) => {
      const ids = new Set(action.payload);
      state.items = state.items.filter((item) => !ids.has(item.id));
      state.selectedItems = state.selectedItems.filter((id) => !ids.has(id));
    },
    updateItem: (
      state,
      action: PayloadAction<{ id: string; patch: InvoiceEditPatch }>
    ) => {
      const target = state.items.find((item) => item.id === action.payload.id);
      if (!target) return;
      const { patch } = action.payload;
      if (patch.type !== undefined) target.type = patch.type.trim() || "其他";
      if (patch.invoiceId !== undefined) target.invoiceId = patch.invoiceId.trim();
      if (patch.amount !== undefined) target.amount = patch.amount;
      if (patch.time !== undefined) target.time = patch.time;
      if (patch.payer !== undefined) target.payer = patch.payer.trim();
      if (patch.receivingCompany !== undefined) {
        target.receivingCompany = patch.receivingCompany.trim();
      }
      target.warnings = rebuildWarnings(target);
      if (state.sortBy) {
        state.items = sort_(state.items, state.sortBy, state.sortOrder);
      }
    },
    toggleSelectAll: (state) => {
      const total = state.items.length;
      state.selectedItems =
        state.selectedItems.length === total ? [] : getIds(state.items);
    },
    selects: (state, action: PayloadAction<string[]>) => {
      state.selectedItems = Array.from(new Set(action.payload));
    },
    toggleSelect: (state, action: PayloadAction<string>) => {
      const ids = new Set(state.selectedItems);
      if (ids.has(action.payload)) {
        ids.delete(action.payload);
      } else {
        ids.add(action.payload);
      }
      state.selectedItems = Array.from(ids);
    },
    sortBy: (state, action: PayloadAction<SortBy>) => {
      state.sortBy = action.payload;
      state.items = sort_(state.items, state.sortBy, state.sortOrder);
    },
    sortOrder: (state, action: PayloadAction<SortOrder>) => {
      state.sortOrder = action.payload;
      state.items = sort_(state.items, state.sortBy, state.sortOrder);
    },
    reorder: (
      state,
      action: PayloadAction<{ oldIndex: number; newIndex: number }>
    ) => {
      const { oldIndex, newIndex } = action.payload;
      if (oldIndex === newIndex) return;
      const items = [...state.items];
      const [moved] = items.splice(oldIndex, 1);
      items.splice(newIndex, 0, moved);
      state.items = items;
      state.sortBy = undefined;
    },
    setProgress: (state, action: PayloadAction<InvoiceProgress | undefined>) => {
      state.progress = action.payload;
    },
    clearErrors: (state) => {
      state.errors = [];
    },
    dismissNotice: (state) => {
      state.notice = undefined;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(newFilesData.fulfilled, (state, action) => {
      const stamped = action.payload.items.map((item) => ({
        ...item,
        addedOrder: state.nextOrder++,
      }));
      const items = [...state.items, ...stamped];
      state.items = sort_(items, state.sortBy, state.sortOrder);
      state.errors = [...state.errors, ...action.payload.errors];
      if (stamped.length > 0) {
        state.notice = `已添加 ${stamped.length} 张发票`;
      }
      state.pending = false;
      state.progress = undefined;
    });
    builder.addCase(newFilesData.rejected, (state, action) => {
      state.errors.push(action.error.message || "读取发票失败");
      state.pending = false;
      state.progress = undefined;
    });
    builder.addCase(newFilesData.pending, (state) => {
      state.pending = true;
      state.notice = undefined;
    });
  },
});

export const actions = invoiceSlice.actions;

export default invoiceSlice.reducer;
