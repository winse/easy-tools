import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SortBy = "NAME" | "MODIFIED" | "TYPE" | "SIZE";
export type SortOrder = "ASC" | "DESC";

export type OutputType = "SINGLE" | "ALL";

export type PageSize = "A4" | "原图尺寸";
export type Orientation = "横向" | "纵向";
export type Margin = "宽边距" | "窄边距" | "无边距";
export type ImageQuality = "原图" | "清晰" | "紧凑";
export type Watermark = "无水印";

export interface IPageSetting {
  pageSize?: PageSize;
  orientation?: Orientation;
  margin?: Margin;
  quality?: ImageQuality;
  watermark?: Watermark;
}
export class PageSetting implements IPageSetting {
  pageSize?: PageSize;
  orientation?: Orientation;
  margin?: Margin;
  quality?: ImageQuality;
  watermark?: Watermark;

  constructor(setting: IPageSetting = {}) {
    this.pageSize = setting.pageSize || "A4";
    this.orientation = setting.orientation || "纵向";
    this.margin = setting.margin || "窄边距";
    this.quality = setting.quality || "原图";
    this.watermark = setting.watermark || "无水印";
  }

  set(patch: IPageSetting) {
    return new PageSetting({ ...this, ...patch });
  }

  toString() {
    const { pageSize, orientation, margin, quality } = this;
    return pageSize !== "原图尺寸"
      ? `${pageSize}，${orientation}，${margin}，${quality}`
      : `${pageSize}，${margin}，${quality}`;
  }
}

export interface ImageFile {
  id: string;
  file: File;
  rotation: number;
}

export interface ImageToPdfState {
  files: ImageFile[];
  sortBy?: SortBy;
  sortOrder?: SortOrder;
  outputType: OutputType;
  pageSetting: PageSetting;
}

const initialState: ImageToPdfState = {
  files: [],
  sortOrder: "ASC",
  outputType: "ALL",
  pageSetting: new PageSetting(),
};

const nameWithoutExt = (url: string = "") => {
  const filename = url.split("/").pop() || "";
  return (/(.*)\./.exec(filename.split(/[#?]/)[0]) || ["", ""])[1];
};

function sort_(files: ImageFile[], sortBy?: SortBy, sortOrder?: SortOrder) {
  const sorted = [...files];
  if (!sortBy) return sorted;
  const notNumNames = sorted.filter((item) =>
    Number.isNaN(Number(nameWithoutExt(item.file.name)))
  );
  sorted.sort((a, b) => {
    switch (sortBy) {
      case "NAME":
        return notNumNames.length === 0
          ? Number(nameWithoutExt(a.file.name)) - Number(nameWithoutExt(b.file.name))
          : a.file.name.localeCompare(b.file.name);
      case "MODIFIED":
        return a.file.lastModified - b.file.lastModified;
      case "TYPE":
        return a.file.type.localeCompare(b.file.type);
      case "SIZE":
        return a.file.size - b.file.size;
      default:
        return 0;
    }
  });
  return sortOrder === "DESC" ? sorted.reverse() : sorted;
}

export const imageToPdfSlice = createSlice({
  name: "imageToPdf",
  initialState,
  reducers: {
    clear: (state) => {
      state.files = [];
    },
    append: (state, action: PayloadAction<ImageFile[]>) => {
      state.files = [...state.files, ...action.payload];
    },
    deleteFile: (state, action: PayloadAction<string>) => {
      state.files = state.files.filter((item) => item.id !== action.payload);
    },
    rotate: (state, action: PayloadAction<string>) => {
      const item = state.files.find((item) => item.id === action.payload);
      if (item) item.rotation = (item.rotation + 90) % 360;
    },
    sortBy: (state, action: PayloadAction<SortBy>) => {
      state.sortBy = action.payload;
      state.files = sort_(state.files, state.sortBy, state.sortOrder);
    },
    sortOrder: (state, action: PayloadAction<SortOrder>) => {
      state.sortOrder = action.payload;
      state.files = sort_(state.files, state.sortBy, state.sortOrder);
    },
    reorder: (
      state,
      action: PayloadAction<{ oldIndex: number; newIndex: number }>
    ) => {
      const { oldIndex, newIndex } = action.payload;
      if (
        oldIndex < 0 ||
        oldIndex >= state.files.length ||
        newIndex < 0 ||
        newIndex > state.files.length
      ) {
        return;
      }
      const targetIndex = oldIndex < newIndex ? newIndex - 1 : newIndex;
      if (oldIndex === targetIndex) return;
      const files = [...state.files];
      const [moved] = files.splice(oldIndex, 1);
      files.splice(targetIndex, 0, moved);
      state.files = files;
      state.sortBy = undefined;
    },
    moveBy: (state, action: PayloadAction<{ index: number; delta: -1 | 1 }>) => {
      const { index, delta } = action.payload;
      const next = index + delta;
      if (index < 0 || index >= state.files.length || next < 0 || next >= state.files.length) {
        return;
      }
      const files = [...state.files];
      const [moved] = files.splice(index, 1);
      files.splice(next, 0, moved);
      state.files = files;
      state.sortBy = undefined;
    },
    changeOutputType: (state, action: PayloadAction<OutputType>) => {
      state.outputType = action.payload;
    },
    changePageSize: (state, action: PayloadAction<PageSize>) => {
      state.pageSetting = state.pageSetting.set({ pageSize: action.payload });
    },
    changeOrientation: (state, action: PayloadAction<Orientation>) => {
      state.pageSetting = state.pageSetting.set({ orientation: action.payload });
    },
    changeMargin: (state, action: PayloadAction<Margin>) => {
      state.pageSetting = state.pageSetting.set({ margin: action.payload });
    },
    changeQuality: (state, action: PayloadAction<ImageQuality>) => {
      state.pageSetting = state.pageSetting.set({ quality: action.payload });
    },
    changeWatermark: (state, action: PayloadAction<Watermark>) => {
      state.pageSetting = state.pageSetting.set({ watermark: action.payload });
    },
  },
});

export const actions = imageToPdfSlice.actions;

export default imageToPdfSlice.reducer;
