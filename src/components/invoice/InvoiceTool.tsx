import React from "react";

import {
  Button,
  ButtonGroup,
  Expander,
  HTMLSelect,
  InputGroup,
  Section,
  SectionCard,
  Spinner,
  SpinnerSize,
} from "@blueprintjs/core";

import FileSaver from "file-saver";
import classNames from "classnames";
import shortid from "shortid";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { InvoiceStatus } from "../../features/invoice/invoiceSlice";
import { ns } from "../../common/variables";
import { newFilesData } from "../../features/invoice/fetchData";
import logo from "../../logo.svg";
import { InvoiceTable } from "./InvoiceTable";
import { buildInvoiceCsv, exportInvoices, InvoiceLayout } from "./savePdf";
import { showError, showSuccess } from "../../App";

import "../_app.scss";
import "./_invoice.scss";

export function InvoiceTool() {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const selectedItems = useAppSelector((state) => state.invoice.selectedItems);
  const pending = useAppSelector((state) => state.invoice.pending);

  const [keyword, setKeyword] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | InvoiceStatus>("all");
  const [layout, setLayout] = React.useState<InvoiceLayout>("A4-2");
  const [busy, setBusy] = React.useState(false);
  const [draggingFile, setDraggingFile] = React.useState(false);

  const addFiles = (files: File[]) => {
    const pdfs = files.filter((file) => /\.pdf$/i.test(file.name) || file.type === "application/pdf");
    if (pdfs.length) dispatch(newFilesData(pdfs));
  };

  const selected = items.filter((item) => selectedItems.includes(item.id));
  const exportItems = selected.length ? selected : items;

  const openPdf = async () => {
    const previewWindow = window.open("", "_blank");
    setBusy(true);
    try {
      const bytes = await exportInvoices(exportItems, layout);
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      if (previewWindow) {
        previewWindow.location.href = url;
      } else {
        window.open(url, "_blank");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      previewWindow?.close();
      showError(error instanceof Error ? error.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  const savePdf = async () => {
    setBusy(true);
    try {
      const bytes = await exportInvoices(exportItems, layout);
      FileSaver.saveAs(new Blob([bytes], { type: "application/pdf" }), `发票-${shortid.generate()}.pdf`);
      showSuccess(`已导出 ${exportItems.length} 张发票`);
    } catch (error) {
      showError(error instanceof Error ? error.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={ns}>
      <Section
        icon={<img src={logo} className={`${ns}-logo`} alt="logo" />}
        title="票夹"
        rightElement={
          <InputGroup
            leftIcon="search"
            placeholder="搜索发票号 / 公司 / 类型 / 文件名"
            value={keyword}
            onChange={(event) => setKeyword(event.currentTarget.value)}
            small
          />
        }
        elevation={1}
      >
        <SectionCard padded={false} className={`${ns}-content`}>
          <div
            className={classNames("invoice-drop-zone", { active: draggingFile })}
            onDragOver={(event) => {
              if (Array.from(event.dataTransfer.types).includes("Files")) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
                setDraggingFile(true);
              }
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setDraggingFile(false);
              }
            }}
            onDrop={(event) => {
              if (!event.dataTransfer.files.length) return;
              event.preventDefault();
              setDraggingFile(false);
              addFiles(Array.from(event.dataTransfer.files));
            }}
          >
            <div className="invoice-toolbar">
            <ButtonGroup minimal>
              <Button
                text="全部"
                active={statusFilter === "all"}
                onClick={() => setStatusFilter("all")}
              />
              <Button
                text="异常"
                active={statusFilter === "invalid"}
                onClick={() => setStatusFilter(InvoiceStatus.invalid)}
              />
            </ButtonGroup>
            <Expander />
            <span className="invoice-toolbar-label">排版</span>
            <HTMLSelect
              value={layout}
              onChange={(event) => setLayout(event.currentTarget.value as InvoiceLayout)}
              options={[
                { value: "A4-2", label: "A4 · 每张 2 联" },
                { value: "A4-4", label: "A4 · 每张 4 联" },
                { value: "original", label: "原票尺寸" },
              ]}
            />
          </div>

          <InvoiceTable keyword={keyword} statusFilter={statusFilter} />

          <div className={`${ns}-actions`}>
            <input
              ref={inputRef}
              style={{ display: "none" }}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files || []);
                if (files.length) addFiles(files);
                event.currentTarget.value = "";
              }}
            />
            <Button icon="plus" text="添加发票" onClick={() => inputRef.current?.click()} />
            <Button
              icon="export"
              text="导出明细 CSV"
              onClick={() => {
                const csv = buildInvoiceCsv(items);
                FileSaver.saveAs(new Blob([csv], { type: "text/csv;charset=utf-8" }), `发票明细-${shortid.generate()}.csv`);
              }}
            />

            <Expander />

            <Button
              text="打印 / 预览"
              disabled={busy || !exportItems.length}
              onClick={() => void openPdf()}
            />
            <Button
              text={selected.length ? `导出所选 ${selected.length} 张` : "导出全部"}
              intent="primary"
              disabled={busy || !exportItems.length}
              onClick={() => void savePdf()}
            />
          </div>
          </div>
        </SectionCard>

        {(pending || busy) && (
          <Spinner
            intent="primary"
            size={SpinnerSize.LARGE}
            className="app-overlay-spinner"
          />
        )}
      </Section>
    </div>
  );
}
