import logo from "../logo.svg";

import { Button, Section, SectionCard, ButtonGroup, Expander } from "@blueprintjs/core";

import { InvoiceTable } from "./InvoiceTable";

import "./_invoice.scss";

export function Invoice() {
  return (
    <div className="invoice">
      <Section
        icon={<img src={logo} className="invoice-logo" alt="logo" />}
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
        <SectionCard padded={false} className="invoice-content">
          <InvoiceTable />
          <div className="invoice-actions">
            <Button icon="plus" text="添加发票" />
            <Expander />
            <Button text="打印发票" />
            <Button text="导出发票" intent="primary" />
          </div>
        </SectionCard>
      </Section>
    </div>
  );
}
