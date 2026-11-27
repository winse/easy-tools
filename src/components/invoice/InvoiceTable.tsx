import { Button, Checkbox, Icon, Props } from "@blueprintjs/core";

import classNames from "classnames";
import { useAppDispatch, useAppSelector } from "../../app/hooks";

import { ns } from "../../common/variables";

import "../_table.scss";
import { InvoiceItem, InvoiceStatus, actions } from "../../features/invoice/invoiceSlice";
import { Marker } from "./Marker";

export function invoiceStatus(item: InvoiceItem, items: InvoiceItem[]) {
  if (!item.invoiceId) return InvoiceStatus.invalid;
  const same = items.filter((i) => i.invoiceId === item.invoiceId);
  if (same.length > 1 && item !== same[0]) return InvoiceStatus.duplicate;
  return undefined;
}

export interface IInvoiceTableProps extends Props {
  keyword: string;
  statusFilter?: InvoiceStatus | "all";
}

export function InvoiceTable({ className, keyword, statusFilter = "all" }: IInvoiceTableProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const selectedItems = useAppSelector((state) => state.invoice.selectedItems);
  const sortBy = useAppSelector((state) => state.invoice.sortBy);
  const sortOrder = useAppSelector((state) => state.invoice.sortOrder);
  const errors = useAppSelector((state) => state.invoice.errors);

  const statuses = new Map<InvoiceItem, InvoiceStatus | undefined>(
    items.map((item) => [item, invoiceStatus(item, items)])
  );

  const normalizedKeyword = keyword.trim().toLowerCase();
  const visibleItems = items.filter((item) => {
    const matchesKeyword =
      !normalizedKeyword ||
      [item.type, item.invoiceId, item.payer, item.receivingCompany, item.file.name]
        .some((value) => (value || "").toLowerCase().includes(normalizedKeyword));
    const matchesStatus =
      statusFilter === "all" || !item.invoiceId;
    return matchesKeyword && matchesStatus;
  });

  const visibleIds = new Set(visibleItems.map((item) => item.id));
  const allVisibleSelected = visibleItems.length > 0 && visibleItems.every((item) => selectedItems.includes(item.id));

  const headerSort = (key: "TYPE" | "MODIFIED" | "AMOUNT") => {
    if (sortBy === key) dispatch(actions.sortOrder(sortOrder === "DESC" ? "ASC" : "DESC"));
    else dispatch(actions.sortBy(key));
  };

  const sortIcon = (key: "TYPE" | "MODIFIED" | "AMOUNT") =>
    sortBy === key ? (sortOrder === "DESC" ? "caret-down" : "caret-up") : "blank";

  return (
    <div className={classNames(`${ns}-table`, "invoice-table", className)}>
      <div className={`${ns}-table-head ${ns}-table-row`}>
        <div className="table-cols-1" onClick={() => headerSort("TYPE")}>
          <span>类型</span>
          <Icon icon={sortIcon("TYPE")} size={12} />
        </div>
        <div className="table-cols-2" onClick={() => headerSort("MODIFIED")}>
          <span>开票时间</span>
          <Icon icon={sortIcon("MODIFIED")} size={12} />
        </div>
        <div className="table-cols-3" onClick={() => headerSort("AMOUNT")}>
          <span>金额</span>
          <Icon icon={sortIcon("AMOUNT")} size={12} />
        </div>
        <div className="table-cols-4">收款方信息</div>
        <div className="table-cols-5">其他信息</div>
        <div className="toolbar">
          <Marker
            className="invalid"
            title="缺少发票号码"
            value={items.filter((item) => !item.invoiceId).length}
            onClick={() =>
              dispatch(actions.selects(items.filter((item) => !item.invoiceId).map((item) => item.id)))
            }
          />
          <Marker
            className="duplicate"
            title="重复发票（选择其中一张）"
            value={Array.from(statuses.values()).filter((status) => status === InvoiceStatus.duplicate).length}
            onClick={() =>
              dispatch(
                actions.selects(
                  items
                    .filter((item) => statuses.get(item) === InvoiceStatus.duplicate)
                    .map((item) => item.id)
                )
              )
            }
          />
        </div>
      </div>

      <div className={`${ns}-table-body`}>
        {visibleItems.length === 0 ? (
          <div className="table-empty">
            <Icon icon="document" size={28} />
            <span>{items.length ? "没有匹配的发票" : "拖入 PDF 或点击「添加发票」导入"}</span>
          </div>
        ) : (
          visibleItems.map((item) => (
            <div key={item.id} className={classNames(`${ns}-table-row`, statuses.get(item))}>
              <div className="table-cols-1">
                <Checkbox
                  label={item.type}
                  checked={selectedItems.includes(item.id)}
                  onChange={() => dispatch(actions.toggleSelect(item.id))}
                />
              </div>
              <div className="table-cols-2">{item.time?.format("YYYY-MM-DD") || "-"}</div>
              <div className="table-cols-3">{Number.isNaN(item.amount) ? "-" : `￥${item.amount.toFixed(2)}`}</div>
              <div className="table-cols-4" title={item.receivingCompany}>{item.receivingCompany || "-"}</div>
              <div className="table-cols-5 memo">
                <div>发票号：</div><div title={item.invoiceId}>{item.invoiceId || "-"}</div>
                <div>付款方：</div><div title={item.payer}>{item.payer || "-"}</div>
                <div>文件名：</div>
                <button
                  type="button"
                  className="invoice-file-link"
                  title={item.file.name}
                  onClick={() => {
                      const url = URL.createObjectURL(item.file);
                      window.open(url, "_blank");
                      setTimeout(() => URL.revokeObjectURL(url), 60_000);
                    }}
                  >{item.file.name}</button>
                {!!item.warnings?.length && (
                  <div className="invoice-warning" title={item.warnings.join("；")}>
                    <Icon icon="warning-sign" size={12} /> {item.warnings.join("；")}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className={`${ns}-table-footer`}>
        <div className={`${ns}-table-row`}>
          <div className="table-cols-1">
            <Checkbox
              label="全选"
              disabled={!visibleItems.length}
              indeterminate={!allVisibleSelected && visibleItems.some((item) => selectedItems.includes(item.id))}
              checked={allVisibleSelected}
              onChange={() => {
                const ids = visibleItems.map((item) => item.id);
                if (allVisibleSelected) {
                  dispatch(actions.selects(selectedItems.filter((id) => !visibleIds.has(id))));
                } else {
                  dispatch(actions.selects(Array.from(new Set([...selectedItems, ...ids]))));
                }
              }}
            />
          </div>
          <Button
            minimal
            icon={<Icon icon="trash" size={12} />}
            text="删除所选"
            disabled={!selectedItems.length}
            onClick={() => dispatch(actions.deleteFile(selectedItems))}
          />
          <div className="table-cols-5">
            <span>已选 {selectedItems.length} / {items.length} 张</span>
            <span>
              合计：￥{items
                .filter((item) => selectedItems.includes(item.id) && !Number.isNaN(item.amount))
                .reduce((sum, item) => sum + item.amount, 0)
                .toFixed(2)}
            </span>
          </div>
        </div>
        {errors.length > 0 && (
          <div className="invoice-errors">
            <Icon icon="warning-sign" size={12} />
            <span>{errors[errors.length - 1]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
