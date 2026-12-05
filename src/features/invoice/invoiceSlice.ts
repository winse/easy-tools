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
        const delta = (a.time?.valueOf() || 0) - (b.time?.valueOf() || 0);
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
  time: moment.Moment;
  invoiceId: string;
  amount: number;
  payer?: string;
  receivingCompany?: string;
  warnings?: string[];
}

export interface InvoiceState {
  items: InvoiceItem[];
  selectedItems: string[];
  sortBy?: SortBy;
  sortOrder?: SortOrder;
  pending: boolean;
  errors: string[];
  notice?: string;
}

const initialState: InvoiceState = {
  items: [],
  selectedItems: [],
  sortOrder: "ASC",
  pending: false,
  errors: [],
};

const getIds = (items: InvoiceItem[]) => items.map((item) => item.id);

export const invoiceSlice = createSlice({
  name: "invoice",
  initialState,
  reducers: {
    clear: (state) => {
      state.items = [];
      state.selectedItems = [];
      state.errors = [];
      state.notice = undefined;
    },
    deleteFile: (state, action: PayloadAction<string[]>) => {
      const ids = new Set(action.payload);
      state.items = state.items.filter((item) => !ids.has(item.id));
      state.selectedItems = state.selectedItems.filter((id) => !ids.has(id));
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
    dismissNotice: (state) => {
      state.notice = undefined;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(newFilesData.fulfilled, (state, action) => {
      const items = [...state.items, ...action.payload.items];
      state.items = sort_(items, state.sortBy, state.sortOrder);
      state.errors = [...state.errors, ...action.payload.errors];
      state.notice = `已添加 ${action.payload.items.length} 张发票`;
      state.pending = false;
    });
    builder.addCase(newFilesData.rejected, (state, action) => {
      state.errors.push(action.error.message || "读取发票失败");
      state.pending = false;
    });
    builder.addCase(newFilesData.pending, (state) => {
      state.pending = true;
      state.notice = undefined;
    });
  },
});

export const actions = invoiceSlice.actions;

export default invoiceSlice.reducer;
