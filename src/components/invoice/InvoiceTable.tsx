import { Button, Checkbox, Divider, Expander, Icon, Props } from "@blueprintjs/core";

import classNames from "classnames";
import moment from "moment";
import { useAppDispatch, useAppSelector } from "../../app/hooks";

import { ns } from "../../common/variables";

import "../_table.scss";
import { InvoiceItem, InvoiceStatus, actions } from "../../features/invoice/invoiceSlice";
import { Marker } from "./Marker";

function invoiceStatusToString(item: InvoiceItem, items: InvoiceItem[]) {
    if (!item.invoiceId) {
        return InvoiceStatus.invalid;
    } else {
        let sameItems = items.filter((i) => i.invoiceId === item.invoiceId);
        if (sameItems.length > 1 && item !== sameItems[0]) {
            return InvoiceStatus.duplicate;
        }
    }
}

export interface IInvoiceTableProps extends Props {}
export function InvoiceTable({ className }: IInvoiceTableProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const selectedItems = useAppSelector((state) => state.invoice.selectedItems);

  const sortBy = useAppSelector((state) => state.invoice.sortBy);
  const sortOrder = useAppSelector((state) => state.invoice.sortOrder);

  const statuses: Map<InvoiceItem, InvoiceStatus> = useAppSelector((state) =>
      state.invoice.items.reduce((value, item) => {
          value.set(item, invoiceStatusToString(item, items));
          return value;
      }, new Map<InvoiceItem, InvoiceStatus>())
  );

  return (
    <div className={classNames(`${ns}-table`, className)}>
      <div className={`${ns}-table-head ${ns}-table-row`}>
        <div className="table-cols-1" onClick={() => {
          if (sortBy === "TYPE") {
            dispatch(actions.sortOrder(sortOrder === "DESC" ? "ASC" : "DESC"));
          } else {
            dispatch(actions.sortBy("TYPE"));
          }
        }}>
          <span>类型</span>
          <Icon icon={sortBy === "TYPE" ? sortOrder === "DESC" ? "caret-down" : "caret-up" : "blank"} size={12} />
        </div>
        <div className="table-cols-2" onClick={() => {
          if (sortBy === "MODIFIED") {
            dispatch(actions.sortOrder(sortOrder === "DESC" ? "ASC" : "DESC"));
          } else {
            dispatch(actions.sortBy("MODIFIED"));
          }
        }}>
          <span>开票时间</span>
          <Icon icon={sortBy === "MODIFIED" ? sortOrder === "DESC" ? "caret-down" : "caret-up" : "blank"} size={12} />
        </div>
        <div className="table-cols-3"  onClick={() => {
          if (sortBy === "AMOUNT") {
            dispatch(actions.sortOrder(sortOrder === "DESC" ? "ASC" : "DESC"));
          } else {
            dispatch(actions.sortBy("AMOUNT"));
          }
        }}>
          <span>金额</span>
          <Icon icon={sortBy === "AMOUNT" ? sortOrder === "DESC" ? "caret-down" : "caret-up" : "blank"} size={12} />
        </div>
        <div className="table-cols-4">收款方信息</div>
        <div className="table-cols-5">其他信息</div>
        <div className="toolbar">
          <Marker 
            className="invalid" 
            title="非法" 
            value={Array.from(statuses.values()).filter(status => status===InvoiceStatus.invalid).length}
            onClick={() => {
              let ids = items
                  .map((item, index) => {
                    if (statuses.get(item) === InvoiceStatus.invalid) {
                      return index;
                    }
                  })
                  .filter((i) => i !== undefined);
              dispatch(actions.selects(ids))
            }}
          ></Marker>
          <Marker 
            className="duplicate" 
            title="重复" 
            value={Array.from(statuses.values()).filter(status => status===InvoiceStatus.duplicate).length}
            onClick={() => {
              let ids = items.map((item, index) => statuses.get(item)===InvoiceStatus.duplicate && index).filter(i => i);
              dispatch(actions.selects(ids))
            }}
          ></Marker>
          <Button minimal icon={<Icon icon="refresh" size={12} />} text="清空" onClick={() => {dispatch(actions.clear())}}/>
        </div>
      </div>
      <div className={`${ns}-table-body`}>
        {
          items.map((item, index) => (
            <div key={index} className={classNames(`${ns}-table-row`, statuses.get(item))}>
              <div className="table-cols-1">
                <Checkbox label={item.type} checked={selectedItems.includes(index)} onChange={(e) => {
                  dispatch(actions.toggleSelect(index))
                }} />
              </div>
              <div className="table-cols-2">{item.time.format("YYYY-MM-DD")}</div>
              <div className="table-cols-3">{Number.isNaN(item.amount) ? "-" : `￥${item.amount}`}</div>
              <div className="table-cols-4" title={item.receivingCompany}>{item.receivingCompany}</div>
              <div className="table-cols-5 memo">
                <div>发票号：</div><div title={item.invoiceId}>{item.invoiceId}</div>
                <div>付款方：</div><div title={item.payer}>{item.payer}</div>
                <div>文件名：</div>
                <a href="javascript:;">
                  <div 
                    title={item.file.name} 
                    onClick={async () => {
                      const pdfUrl = URL.createObjectURL(item.file);
                      try {
                        window.open(pdfUrl, "_blank");
                      } catch(e) {
                        URL.revokeObjectURL(pdfUrl);
                      }
                    }}
                  >{item.file.name}</div>
                </a>
              </div>
            </div>
          ))
        }
      </div>
      <div className={`${ns}-table-footer`}>
        <div className={`${ns}-table-row`}>
          <div className="table-cols-1">
            <Checkbox label="全选"
              indeterminate={selectedItems.length > 0 && selectedItems.length < items.length}
              checked={selectedItems.length > 0 && selectedItems.length === items.length}
              onChange={(e) => {
                dispatch(actions.toggleSelectAll())
              }} />
          </div>
          <Divider />
          <Button minimal icon={<Icon icon="timeline-line-chart" size={12} />} text="数据报表" />
          <Button minimal icon={<Icon icon="trash" size={12} />} text="删除" onClick={() => {
            dispatch(actions.deleteFile(selectedItems))
          }}/>
          <div className="table-cols-5">
            <span>已选择 {selectedItems.length} / {items.length} 张</span>
            <span title={items.map(item => item.amount).reduce((t, v) => (t ? t + "+" : "") + v, "")}>
              合计：￥{items.map(item => item.amount).filter(a => a).reduce((t, v) => t + v, 0).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
