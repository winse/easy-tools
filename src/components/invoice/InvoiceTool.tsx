import React from 'react';

import { Button, ButtonGroup, Expander, Section, SectionCard } from "@blueprintjs/core";

import { v4 as uuidv4 } from 'uuid';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ns } from "../../common/variables";
import { InvoiceTable } from "./InvoiceTable";

import "../_app.scss";

import FileSaver from 'file-saver';
import { newFilesData } from '../../features/invoice/fetchData';
import logo from "../../logo.svg";
import { exportInvoice } from './savePdf';

export function InvoiceTool() {  
  const inputRef = React.useRef<HTMLInputElement>(null);

  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);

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
              }}
            />
            <Button icon="plus" text="添加发票" onClick={() => inputRef.current?.click()}/>

            <Expander />

            <Button text="打印发票" onClick={async () => {
              const pdfBytes = await exportInvoice(items);
              FileSaver.saveAs(
                new Blob([pdfBytes], { type: "application/octet-stream" }),
                `invoice-${uuidv4()}.pdf`
              );
            }} />
            <Button text="导出发票" intent="primary" />
          </div>
        </SectionCard>
      </Section>
    </div>
  );
}
