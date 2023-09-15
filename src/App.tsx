import { Invoice } from "./components/Invoice";

import { FocusStyleManager } from "@blueprintjs/core";

import "./App.scss";

FocusStyleManager.onlyShowFocusOnTabs();

export default function App() {
  return <Invoice />;
}
