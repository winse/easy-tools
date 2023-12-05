import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SortBy = "NAME" | "MODIFIED" | "TYPE" | "SIZE";
export type SortOrder = "ASC" | "DESC";

export type OutputType = "SINGLE" | "ALL";

export type PageSize = "A4" | "原图尺寸";
export type Orientation = "横向" | "纵向";
export type Margin = "宽边距" | "窄边距";
export type Watermark = "无水印";

export interface IPageSetting {
  pageSize?: PageSize;
  orientation?: Orientation;
  margin?: Margin;
  watermark?: Watermark;
}
export class PageSetting implements IPageSetting {
  pageSize?: PageSize;
  orientation?: Orientation;
  margin?: Margin;
  watermark?: Watermark;

  constructor() {
    this.pageSize = "A4";
    this.orientation = "横向";
    this.margin = "窄边距";
    this.watermark = "无水印";
  }

  set({ pageSize, orientation, margin, watermark }: IPageSetting) {
    const that = new PageSetting();
    that.pageSize = pageSize || this.pageSize;
    that.orientation = orientation || this.orientation;
    that.margin = margin || this.margin;
    that.watermark = watermark || this.watermark;
    return that;
  }

  toString() {
    const { pageSize, orientation, margin, watermark } = this;
    return pageSize !== "原图尺寸"
      ? `${pageSize}，${orientation}，${margin}，${watermark}`
      : `${pageSize}，${watermark}`;
  }
}

export interface ImageToPdfState {
  files: Array<File>;
  sortBy?: SortBy;
  sortOrder?: SortOrder;
  outputType: OutputType; // 合并到一个，还是一图一pdf
  pageSetting: PageSetting;
}

const initialState: ImageToPdfState = {
  files: [],
  sortOrder: "ASC",
  outputType: "ALL",
  pageSetting: new PageSetting(),
};

const nameWithoutExt = (url: string = "") => {
  const temp = url.split("/");
  const filename = temp[temp.length - 1];
  const filenameWithoutSuffix = filename.split(/#|\?/)[0];
  // return (/\.[^./\\]*$/.exec(filenameWithoutSuffix) || [""])[0];
  return (/(.*)\./.exec(filenameWithoutSuffix) || ["", ""])[1];
};

export const imageToPdfSlice = createSlice({
  name: "imageToPdf",
  initialState,
  // The `reducers` field lets us define reducers and generate associated actions
  reducers: {
    clear: (state) => {
      state.files = [];
    },
    append: (state, action: PayloadAction<File[]>) => {
      state.files = [...state.files, ...action.payload];
    },
    deleteFile: (state, action: PayloadAction<number>) => {
      const files = [...state.files];
      files.splice(action.payload, 1);
      state.files = files;
    },
    sortBy: (state, action: PayloadAction<SortBy>) => {
      const sortBy = action.payload;

      let files = [...state.files];
      // 都是数字
      const notNumNames = files
        .map((file) => file.name)
        .filter((file) => {
          const n = Number(nameWithoutExt(file));
          return Number.isNaN(n);
        });
      files.sort((a, b) => {
        switch (sortBy) {
          case "NAME": {
            if (notNumNames.length === 0) {
              const aa = Number(nameWithoutExt(a.name));
              const bb = Number(nameWithoutExt(b.name));
              const delta = aa - bb;
              return delta > 0 ? 1 : delta === 0 ? 0 : -1;
            } else {
              return a.name.localeCompare(b.name);
            }
          }
          case "MODIFIED": {
            const delta = a.lastModified - b.lastModified;
            return delta > 0 ? 1 : delta === 0 ? 0 : -1;
          }
          case "TYPE":
            return a.type.localeCompare(b.type);
          case "SIZE": {
            const delta = a.size - b.size;
            return delta > 0 ? 1 : delta === 0 ? 0 : -1;
          }
        }
      });
      if (state.sortOrder === "DESC") {
        files = files.reverse();
      }

      state.sortBy = sortBy;
      state.files = files;
    },
    sortOrder: (state, action: PayloadAction<SortOrder>) => {
      const sortOrder = action.payload;

      let files = [...state.files];
      if (sortOrder !== state.sortOrder) {
        files = files.reverse();
      }

      state.sortOrder = sortOrder;
      state.files = files;
    },
    reorder: (
      state,
      action: PayloadAction<{ oldIndex: number; newIndex: number }>
    ) => {
      console.log("reorder", action);
      if (action.payload.oldIndex !== action.payload.newIndex) {
        let newFiles = [...state.files];
        let { oldIndex, newIndex } = action.payload;

        const oldFile = newFiles[oldIndex];
        // 先处理大的
        if (newIndex > oldIndex) {
          newFiles.splice(newIndex, 0, oldFile);
          newFiles.splice(oldIndex, 1);
        } else {
          newFiles.splice(oldIndex, 1);
          newFiles.splice(newIndex, 0, oldFile);
        }
        state.files = newFiles;
      }
    },
    changeOutputType: (state, action: PayloadAction<OutputType>) => {
      const type = action.payload;
      state.outputType = type;
    },
    changePageSize: (state, action: PayloadAction<PageSize>) => {
      const oldSetting = state.pageSetting;
      if (oldSetting.pageSize !== action.payload)
        state.pageSetting = oldSetting.set({ pageSize: action.payload });
    },
    changeOrientation: (state, action: PayloadAction<Orientation>) => {
      const oldSetting = state.pageSetting;
      if (oldSetting.orientation !== action.payload)
        state.pageSetting = oldSetting.set({ orientation: action.payload });
    },
    changeMargin: (state, action: PayloadAction<Margin>) => {
      const oldSetting = state.pageSetting;
      if (oldSetting.margin !== action.payload)
        state.pageSetting = oldSetting.set({ margin: action.payload });
    },
    changeWatermark: (state, action: PayloadAction<Watermark>) => {
      const oldSetting = state.pageSetting;
      if (oldSetting.watermark !== action.payload)
        state.pageSetting = oldSetting.set({ watermark: action.payload });
    },
  },
  // The `extraReducers` field lets the slice handle actions defined elsewhere,
  // including actions generated by createAsyncThunk or in other slices.
  extraReducers: (builder) => {},
});

export const actions = imageToPdfSlice.actions;

export default imageToPdfSlice.reducer;
