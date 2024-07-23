import React from 'react';

import { Button, ButtonGroup, Expander, Section, SectionCard, Spinner, SpinnerSize } from "@blueprintjs/core";

import FileSaver from 'file-saver';
import shortid from 'shortid';

import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ns } from "../../common/variables";
import { newFilesData } from '../../features/invoice/fetchData';
import logo from "../../logo.svg";
import { InvoiceTable } from "./InvoiceTable";
import { exportInvoice } from './savePdf';

import "../_app.scss";
import "./_invoice.scss";

export function InvoiceTool() {  
  const inputRef = React.useRef<HTMLInputElement>(null);

  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const pending = useAppSelector((state) => state.invoice.pending);

  return (
    <div className={ns}>
      <Section
        icon={<img src={logo} className={`${ns}-logo`} alt="logo" />}
        title="票夹"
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
          <InvoiceTable />
          
          <div className={`${ns}-actions`}>
            <input
              ref={inputRef}
              style={{ display: "none" }}
              type="file"
              accept=".pdf"
              multiple
              onClick={(e) => e.stopPropagation()}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                dispatch(newFilesData(Array.from(e.target.files!)));
                e.target.value = '';
              }}
            />
            <Button icon="plus" text="添加发票" onClick={() => inputRef.current?.click()}/>

            <Expander />

            <Button text="打印发票" title="以A5大小打印表格中所有的发票" onClick={async () => {
              const pdfBytes = await exportInvoice(items);
              const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
              const pdfUrl = URL.createObjectURL(pdfBlob);
              try {
                window.open(pdfUrl, "_blank");
              } catch(e) {
                URL.revokeObjectURL(pdfUrl);
              }
            }} />
            <Button text="导出发票" intent="primary" onClick={async () => {
              const pdfBytes = await exportInvoice(items);
              FileSaver.saveAs(
                new Blob([pdfBytes], { type: "application/octet-stream" }),
                `invoice-${shortid.generate()}.pdf`
              );
            }} />
          </div>
        </SectionCard>

        {pending && <Spinner
          intent="primary"
          size={SpinnerSize.LARGE}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(128,128,128,0.2)"
          }}
        />}
      </Section>
    </div>
  );
}
