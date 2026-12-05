import React from "react";

import {
  Button,
  ButtonGroup,
  Dialog,
  DialogBody,
  DialogFooter,
  Divider,
  Expander,
  Icon,
  Popover,
  Section,
  SectionCard,
} from "@blueprintjs/core";
import FileSaver from "file-saver";

import classNames from "classnames";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { ns } from "../../common/variables";
import { formatTimestamp } from "../../common/format";
import { buildZip } from "../../common/zip";
import {
  actions,
  ImageFile,
  ImageQuality,
  Margin,
} from "../../features/image-to-pdf/imageToPdfSlice";
import {
  ImageToPdfTable,
  toImageFiles,
} from "./ImageToPdfTable";
import { createPdf, fileNameFor } from "./createPdf";
import { showError, showSuccess } from "../../App";

import logo from "./image2pdf.svg";

import "../_app.scss";
import "./_image-to-pdf.scss";

export function ImageToPdfTool() {
  const dispatch = useAppDispatch();
  const files = useAppSelector((state) => state.imageToPdf.files);
  const outputType = useAppSelector((state) => state.imageToPdf.outputType);
  const {
    pageSize,
    orientation,
    margin,
    quality = "原图",
  } = useAppSelector((state) => state.imageToPdf.pageSetting);

  const [isPageSettingOpen, setPageSettingOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<ImageFile | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const isAllType = outputType === "ALL";
  const isSingleType = outputType === "SINGLE";

  React.useEffect(() => {
    if (!preview) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(preview.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  const addFiles = (newFiles: File[]) => {
    dispatch(actions.append(toImageFiles(newFiles)));
  };

  const exportPdf = async (openPreview: boolean) => {
    const previewWindow = openPreview ? window.open("", "_blank") : null;
    setBusy(true);
    try {
      if (openPreview) {
        const bytes = await createPdf(files, pageSize, orientation, margin, quality);
        const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        if (previewWindow) {
          previewWindow.location.href = url;
        } else {
          window.open(url, "_blank");
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        return;
      }

      if (outputType === "SINGLE") {
        if (files.length === 1) {
          const single = await createPdf([files[0]], pageSize, orientation, margin, quality);
          FileSaver.saveAs(
            new Blob([single], { type: "application/pdf" }),
            fileNameFor(files[0], 0)
          );
          showSuccess("PDF 已导出");
        } else {
          const entries = [];
          for (let index = 0; index < files.length; index++) {
            const single = await createPdf([files[index]], pageSize, orientation, margin, quality);
            entries.push({
              name: fileNameFor(files[index], index),
              data: single,
            });
          }
          const zipBytes = buildZip(entries);
          FileSaver.saveAs(
            new Blob([zipBytes], { type: "application/zip" }),
            `图片转PDF-${formatTimestamp()}.zip`
          );
          showSuccess(`已将 ${files.length} 个 PDF 打包为 ZIP 导出`);
        }
      } else {
        const bytes = await createPdf(files, pageSize, orientation, margin, quality);
        FileSaver.saveAs(
          new Blob([bytes], { type: "application/pdf" }),
          `图片转PDF-${formatTimestamp()}.pdf`
        );
        showSuccess("PDF 已导出");
      }
    } catch (error) {
      previewWindow?.close();
      showError(error instanceof Error ? error.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={ns}>
      <Section
        icon={<img src={logo} style={{ width: "48px" }} className={`${ns}-logo`} alt="logo" />}
        title="图片转 PDF"
        elevation={1}
      >
        <SectionCard padded={false} className={`${ns}-content`}>
          <ImageToPdfTable onFilesAdded={addFiles} onPreview={setPreview} />

          <div className={`${ns}-actions`}>
            <Button
              text="合并输出"
              rightIcon={isAllType ? <span className="radio"><Icon icon="tick" size={12} /></span> : undefined}
              className={isAllType ? "option-checked" : ""}
              active={isAllType}
              onClick={() => dispatch(actions.changeOutputType("ALL"))}
            />
            <Button
              text="逐个输出"
              rightIcon={isSingleType ? <span className="radio"><Icon icon="tick" size={12} /></span> : undefined}
              className={isSingleType ? "option-checked" : ""}
              active={isSingleType}
              onClick={() => dispatch(actions.changeOutputType("SINGLE"))}
            />

            <Popover
              placement="top"
              canEscapeKeyClose
              usePortal
              enforceFocus={false}
              matchTargetWidth
              modifiers={{ arrow: { enabled: false }, flip: { enabled: true } }}
              onOpening={() => setPageSettingOpen(true)}
              onClosing={() => setPageSettingOpen(false)}
              content={
                <div className="page-setting">
                  <ButtonGroup>
                    <Button
                      text="A4"
                      className={classNames({ checked: pageSize === "A4" })}
                      onClick={() => dispatch(actions.changePageSize("A4"))}
                    />
                    <Button
                      text="原图尺寸"
                      className={classNames({ checked: pageSize === "原图尺寸" })}
                      onClick={() => dispatch(actions.changePageSize("原图尺寸"))}
                    />
                  </ButtonGroup>
                  {pageSize !== "原图尺寸" && (
                    <>
                      <Divider />
                      <ButtonGroup>
                        <Button
                          text="横向"
                          className={classNames({ checked: orientation === "横向" })}
                          onClick={() => dispatch(actions.changeOrientation("横向"))}
                        />
                        <Button
                          text="纵向"
                          className={classNames({ checked: orientation === "纵向" })}
                          onClick={() => dispatch(actions.changeOrientation("纵向"))}
                        />
                      </ButtonGroup>
                    </>
                  )}
                  <Divider />
                  <ButtonGroup>
                    {(["无边距", "窄边距", "宽边距"] as Margin[]).map((value) => (
                      <Button
                        key={value}
                        text={value}
                        className={classNames({ checked: margin === value })}
                        onClick={() => dispatch(actions.changeMargin(value))}
                      />
                    ))}
                  </ButtonGroup>
                  <Divider />
                  <ButtonGroup>
                    {(["原图", "清晰", "紧凑"] as ImageQuality[]).map((value) => (
                      <Button
                        key={value}
                        text={value}
                        className={classNames({ checked: quality === value })}
                        onClick={() => dispatch(actions.changeQuality(value))}
                      />
                    ))}
                  </ButtonGroup>
                </div>
              }
            >
              <Button
                className="page-setting-button"
                text={`${pageSize}，${pageSize === "原图尺寸" ? "" : `${orientation}，`}${margin}，${quality}`}
                rightIcon={isPageSettingOpen ? "chevron-up" : "chevron-down"}
              />
            </Popover>

            <Expander />

            <Button
              icon="eye-open"
              text="预览"
              disabled={!files.length || busy}
              onClick={() => void exportPdf(true)}
            />
            <Button
              text={isSingleType && files.length > 1 ? "打包 ZIP" : "输出 PDF"}
              intent="primary"
              icon="export"
              disabled={!files.length || busy}
              onClick={() => void exportPdf(false)}
            />
          </div>
        </SectionCard>
      </Section>

      <Dialog
        isOpen={!!preview}
        onClose={() => setPreview(null)}
        title={preview?.file.name || "图片预览"}
        icon="eye-open"
        canOutsideClickClose
      >
        <DialogBody className="image-preview-dialog">
          {previewUrl && (
            <img
              src={previewUrl}
              alt={preview?.file.name}
              style={{ transform: `rotate(${preview?.rotation || 0}deg)` }}
            />
          )}
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button
                icon="image-rotate-right"
                text="旋转"
                onClick={() => {
                  if (preview) {
                    dispatch(actions.rotate(preview.id));
                    setPreview({ ...preview, rotation: (preview.rotation + 90) % 360 });
                  }
                }}
              />
              <Button intent="primary" text="关闭" onClick={() => setPreview(null)} />
            </>
          }
        />
      </Dialog>
    </div>
  );
}
