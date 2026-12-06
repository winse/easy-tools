import { ReactNode, useEffect, useMemo, useState } from "react";
import {
  Button,
  FocusStyleManager,
  Icon,
  IconName,
  OverlayToaster,
  Position,
} from "@blueprintjs/core";

import classNames from "classnames";

import { useAppSelector } from "./app/hooks";
import { ImageToPdfTool } from "./components/image-to-pdf/ImageToPdfTool";
import { InvoiceTool } from "./components/invoice/InvoiceTool";

import "./App.scss";

FocusStyleManager.onlyShowFocusOnTabs();

let toasterInstance: OverlayToaster | null = null;

export function showError(message: string) {
  toasterInstance?.show({ message, intent: "danger", icon: "error", timeout: 6000 });
}

export function showSuccess(message: string) {
  toasterInstance?.show({ message, intent: "success", icon: "tick", timeout: 3000 });
}

const tools: {
  key: string;
  title: string;
  description: string;
  icon: IconName;
  component: ReactNode;
}[] = [
  {
    key: "invoice",
    title: "发票整理",
    description: "解析 PDF 发票、去重并排版打印",
    icon: "document",
    component: <InvoiceTool />,
  },
  {
    key: "image-to-pdf",
    title: "图片转 PDF",
    description: "排序、预览并导出图片为 PDF",
    icon: "media",
    component: <ImageToPdfTool />,
  },
];

function toolIndexFromHash(): number {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  const idx = tools.findIndex((tool) => tool.key === raw);
  return idx >= 0 ? idx : 0;
}

export default function App() {
  const [current, setCurrent] = useState<number>(() => toolIndexFromHash());
  const active = useMemo(() => tools[current], [current]);
  const hasUnsavedWork = useAppSelector(
    (state) => state.invoice.items.length > 0 || state.imageToPdf.files.length > 0
  );

  const selectTool = (index: number) => {
    setCurrent(index);
    const key = tools[index]?.key;
    if (key) {
      const targetHash = `#/${key}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetHash);
      }
    }
  };

  useEffect(() => {
    const onHashChange = () => setCurrent(toolIndexFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedWork]);

  return (
    <div className="application">
      <OverlayToaster
        position={Position.TOP_RIGHT}
        ref={(ref) => {
          toasterInstance = ref;
        }}
      />
      <header className="app-header">
        <div className="app-brand">
          <span className="app-brand-mark">ET</span>
          <div>
            <strong>轻工具箱</strong>
            <small>本地处理 · 不上传文件</small>
          </div>
        </div>
        <nav className="app-nav" aria-label="工具切换">
          {tools.map((tool, index) => (
            <button
              key={tool.key}
              type="button"
              title={tool.title}
              aria-label={tool.title}
              className={classNames("app-nav-item", { active: current === index })}
              onClick={() => selectTool(index)}
            >
              <Icon icon={tool.icon} size={16} />
              <span>{tool.title}</span>
            </button>
          ))}
        </nav>
        <div className="app-header-meta">
          <span className="status-dot" /> 本地运行
        </div>
      </header>

      <main className="app-main">
        <div className="app-tool-meta">
          <div>
            <h1>{active.title}</h1>
            <p>{active.description}</p>
          </div>
          <div className="app-step-hint">
            <Icon icon="info-sign" size={14} /> 文件仅在浏览器内处理
          </div>
        </div>
        <div className="tool-box">
          <div className="tool">{active.component}</div>
        </div>
      </main>

      <div className="pager">
        <Button
          minimal
          icon={<Icon icon="chevron-left" size={48} />}
          className={classNames({ hidden: current === 0 })}
          onClick={() => selectTool(Math.max(0, current - 1))}
          aria-label="上一个工具"
        />
        <Button
          minimal
          icon={<Icon icon="chevron-right" size={48} />}
          className={classNames({ hidden: current === tools.length - 1 })}
          onClick={() => selectTool(Math.min(tools.length - 1, current + 1))}
          aria-label="下一个工具"
        />
      </div>
    </div>
  );
}
