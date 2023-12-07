import { Button, Checkbox, Divider, Expander, Icon, Props } from "@blueprintjs/core";

import classNames from "classnames";
import moment from "moment";
import { useAppDispatch, useAppSelector } from "../../app/hooks";

import { ns } from "../../common/variables";

import "../_table.scss";
import { actions } from "../../features/invoice/invoiceSlice";

export interface IInvoiceTableProps extends Props {}
export function InvoiceTable({ className }: IInvoiceTableProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const selectedItems = useAppSelector((state) => state.invoice.selectedItems);

  const sortBy = useAppSelector((state) => state.invoice.sortBy);
  const sortOrder = useAppSelector((state) => state.invoice.sortOrder);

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
        <div className="table-cols-3">金额</div>
        <div className="table-cols-4">收款方信息</div>
        <div className="table-cols-5">其他信息</div>
        <div>
          <Button minimal icon={<Icon icon="refresh" size={12} />} text="刷新列表" />
        </div>
      </div>
      <div className={`${ns}-table-body`}>
        {
          items.map((item, index) => (
            <div key={index} className={`${ns}-table-row`}>
              <div className="table-cols-1">
                <Checkbox label={item.type} checked={selectedItems.includes(index)} onChange={(e) => {
                  dispatch(actions.toggleSelect(index))
                }} />
              </div>
              <div className="table-cols-2">{item.time.format("YYYY-MM-DD")}</div>
              <div className="table-cols-3">￥{item.amount}</div>
              <div className="table-cols-4" title={item.receivingCompany}>{item.receivingCompany}</div>
              <div className="table-cols-5 memo">
                <div>付款方：</div><div title={item.payer}>{item.payer}</div>
                <div>文件名：</div><div title={item.file.name}>{item.file.name}</div>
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
              合计：￥{items.map(item => item.amount).reduce((t, v) => t + v, 0).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
