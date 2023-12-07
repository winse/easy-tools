import React from "react";

import {
  Button,
  ButtonGroup,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  Divider,
  Expander,
  FileInput,
  Icon,
  InputGroup,
  Popover,
  Props,
  Section,
  SectionCard,
} from "@blueprintjs/core";
import FileSaver from "file-saver";

import classNames from "classnames";
import { v4 as uuidv4 } from 'uuid';

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { ns } from "../../common/variables";
import { actions } from "../../features/image-to-pdf/imageToPdfSlice";
import { ImageToPdfTable } from "./ImageToPdfTable";
import { createPdf } from "./createPdf";

import logo from "./image2pdf.svg";

import "../_app.scss";
import "./_image-to-pdf.scss";
import shortid from "shortid";

export function ImageToPdfTool() {
  const dispatch = useAppDispatch();

  const files = useAppSelector((state) => state.imageToPdf.files);
  const outputType = useAppSelector((state) => state.imageToPdf.outputType);

  const { pageSize, orientation, margin, watermark } = useAppSelector(
    (state) => state.imageToPdf.pageSetting
  );

  const [isPageSettingOpen, setPageSettingOpen] = React.useState(false);

  const isAllType = outputType === "ALL";
  const isSingleType = outputType === "SINGLE";

  return (
    <div className={ns}>
      <Section
        icon={
          <img
            src={logo}
            style={{ width: "48px" }}
            className={`${ns}-logo`}
            alt="logo"
          />
        }
        title="图片转PDF"
        rightElement={
          <ButtonGroup minimal>
            <Button small icon="menu" />
            <Button small icon="minus" />
            <Button small icon="cross" intent="danger" />
          </ButtonGroup>
        }
        elevation={1}
      >
        <SectionCard padded={false} className={`${ns}-content`}>
          <ImageToPdfTable />

          <div className={`${ns}-actions`}>
            <Button
              text="合并输出"
              rightIcon={
                isAllType && (
                  <span className="radio">
                    <Icon icon="tick" size={12} />
                  </span>
                )
              }
              className={isAllType ? "option-checked" : ""}
              onClick={() => dispatch(actions.changeOutputType("ALL"))}
            />
            
            <Button
              text="逐个输出"
              rightIcon={
                isSingleType && (
                  <span className="radio">
                    <Icon icon="tick" size={12} />
                  </span>
                )
              }
              className={isSingleType ? "option-checked" : ""}
              onClick={() => dispatch(actions.changeOutputType("SINGLE"))}
            />

            <Popover
              placement="top"
              canEscapeKeyClose
              usePortal
              enforceFocus={false}
              matchTargetWidth // 修改属性后，如果button长度改了会导致循环. 通过设置按钮的长度限制住
              modifiers={{
                arrow: { enabled: false },
                flip: { enabled: true },
              }}
              onOpening={() => {
                setPageSettingOpen(true);
              }}
              onClosing={() => {
                setPageSettingOpen(false);
              }}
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
                      className={classNames({
                        checked: pageSize === "原图尺寸",
                      })}
                      onClick={() =>
                        dispatch(actions.changePageSize("原图尺寸"))
                      }
                    />
                  </ButtonGroup>
                  {pageSize !== "原图尺寸" && (
                    <>
                      <Divider />
                      <ButtonGroup>
                        <Button
                          text="横向"
                          className={classNames({
                            checked: orientation === "横向",
                          })}
                          onClick={() =>
                            dispatch(actions.changeOrientation("横向"))
                          }
                        />
                        <Button
                          text="纵向"
                          className={classNames({
                            checked: orientation === "纵向",
                          })}
                          onClick={() =>
                            dispatch(actions.changeOrientation("纵向"))
                          }
                        />
                      </ButtonGroup>
                      <Divider />
                      <ButtonGroup>
                        <Button
                          text="宽边距"
                          className={classNames({
                            checked: margin === "宽边距",
                          })}
                          onClick={() =>
                            dispatch(actions.changeMargin("宽边距"))
                          }
                        />
                        <Button
                          text="窄边距"
                          className={classNames({
                            checked: margin === "窄边距",
                          })}
                          onClick={() =>
                            dispatch(actions.changeMargin("窄边距"))
                          }
                        />
                      </ButtonGroup>
                    </>
                  )}
                  <Divider />
                  <ButtonGroup>
                    <Button
                      text="无水印"
                      className={classNames({
                        checked: watermark === "无水印",
                      })}
                      onClick={() =>
                        dispatch(actions.changeWatermark("无水印"))
                      }
                    />
                  </ButtonGroup>
                </div>
              }
            >
              <Button
                className="page-setting-button"
                text={
                  pageSize !== "原图尺寸"
                    ? `${pageSize}，${orientation}，${margin}，${watermark}`
                    : `${pageSize}，${watermark}`
                }
                rightIcon={isPageSettingOpen ? "chevron-up" : "chevron-down"}
              />
            </Popover>
            
            <Expander />
            
            <Button
              text="输出PDF"
              intent="primary"
              onClick={async() => {
                // 导出pdf保存
                const pdfBytes = await createPdf(files, pageSize, orientation);
                FileSaver.saveAs(
                  new Blob([pdfBytes], { type: "application/octet-stream" }),
                  `i2p-${shortid.generate()}.pdf`
                );
              }}
            />
          </div>
        </SectionCard>
      </Section>

    </div>
  );
}
