
import counterReducer from '../features/counter/counterSlice';
import imageToPdfReducer from './image-to-pdf/imageToPdfSlice';
import invoice from './invoice/invoiceSlice';

export const rootReducer = {
  counter: counterReducer,
  imageToPdf: imageToPdfReducer,
  invoice: invoice,
}