import imageToPdfReducer from "./image-to-pdf/imageToPdfSlice";
import invoiceReducer from "./invoice/invoiceSlice";

export const rootReducer = {
  imageToPdf: imageToPdfReducer,
  invoice: invoiceReducer,
};
