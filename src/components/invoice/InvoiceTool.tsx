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

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  actions,
  computeInvoiceStatuses,
  InvoiceStatus,
} from "../../features/invoice/invoiceSlice";
import { ns } from "../../common/variables";
import { formatTimestamp } from "../../common/format";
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
  const progress = useAppSelector((state) => state.invoice.progress);
  const notice = useAppSelector((state) => state.invoice.notice);

  const [keyword, setKeyword] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | InvoiceStatus>("all");
  const [layout, setLayout] = React.useState<InvoiceLayout>("A4-2");
  const [busy, setBusy] = React.useState(false);
  const [draggingFile, setDraggingFile] = React.useState(false);

  React.useEffect(() => {
    if (notice) {
      showSuccess(notice);
      dispatch(actions.dismissNotice());
    }
  }, [notice, dispatch]);

  const addFiles = (files: File[]) => {
    const pdfs = files.filter((file) => /\.pdf$/i.test(file.name) || file.type === "application/pdf");
    if (pdfs.length) dispatch(newFilesData(pdfs));
  };

  const statuses = React.useMemo(() => computeInvoiceStatuses(items), [items]);
  const selectedSet = React.useMemo(() => new Set(selectedItems), [selectedItems]);
  const selected = React.useMemo(
    () => items.filter((item) => selectedSet.has(item.id)),
    [items, selectedSet]
  );

  // 未勾选时导出全部非重复发票；勾选时尊重用户手动选择
  const { exportItems, skippedDuplicates } = React.useMemo(() => {
    if (selected.length > 0) {
      return { exportItems: selected, skippedDuplicates: 0 };
    }
    const nonDuplicates = items.filter(
      (item) => statuses.get(item.id) !== InvoiceStatus.duplicate
    );
    return {
      exportItems: nonDuplicates,
      skippedDuplicates: items.length - nonDuplicates.length,
    };
  }, [items, selected, statuses]);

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
      FileSaver.saveAs(
        new Blob([bytes], { type: "application/pdf" }),
        `发票-${formatTimestamp()}.pdf`
      );
      const exportedCount = exportItems.filter((item) => item.invoiceId).length;
      const suffix =
        skippedDuplicates > 0 ? `（已自动跳过 ${skippedDuplicates} 张重复发票）` : "";
      showSuccess(`已导出 ${exportedCount} 张发票${suffix}`);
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
                  active={statusFilter === InvoiceStatus.invalid}
                  onClick={() => setStatusFilter(InvoiceStatus.invalid)}
                />
                <Button
                  text="重复"
                  active={statusFilter === InvoiceStatus.duplicate}
                  onClick={() => setStatusFilter(InvoiceStatus.duplicate)}
                />
              </ButtonGroup>
              <Expander />
              <span className="invoice-toolbar-label">排版</span>
              <HTMLSelect
                value={layout}
                onChange={(event) => setLayout(event.currentTarget.value as InvoiceLayout)}
                options={[
                  { value: "A4-2", label: "A4 纵向 · 每张 2 联" },
                  { value: "A4-4", label: "A4 横向 · 每张 4 联" },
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
                text={selected.length ? `导出所选 CSV` : "导出明细 CSV"}
                disabled={!exportItems.length}
                onClick={() => {
                  const csv = buildInvoiceCsv(exportItems);
                  FileSaver.saveAs(
                    new Blob([csv], { type: "text/csv;charset=utf-8" }),
                    `发票明细-${formatTimestamp()}.csv`
                  );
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
          <div className="app-overlay-spinner">
            <Spinner intent="primary" size={SpinnerSize.LARGE} />
            {pending && progress && progress.total > 0 && (
              <span className="app-overlay-progress">
                正在解析 {progress.done} / {progress.total} ...
              </span>
            )}
          </div>
        )}
      </Section>
    </div>
  );
}
