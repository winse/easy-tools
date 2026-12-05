import React from "react";
import { Button, Checkbox, Icon, InputGroup, Props } from "@blueprintjs/core";

import classNames from "classnames";
import moment from "moment";
import { useAppDispatch, useAppSelector } from "../../app/hooks";

import { ns } from "../../common/variables";

import "../_table.scss";
import {
  computeInvoiceStatuses,
  InvoiceItem,
  InvoiceStatus,
  actions,
} from "../../features/invoice/invoiceSlice";
import { Marker } from "./Marker";

export interface IInvoiceTableProps extends Props {
  keyword: string;
  statusFilter?: InvoiceStatus | "all";
}

interface EditDraft {
  type: string;
  date: string;
  amount: string;
  invoiceId: string;
  payer: string;
  receivingCompany: string;
}

export function InvoiceTable({ className, keyword, statusFilter = "all" }: IInvoiceTableProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.invoice.items);
  const selectedItems = useAppSelector((state) => state.invoice.selectedItems);
  const sortBy = useAppSelector((state) => state.invoice.sortBy);
  const sortOrder = useAppSelector((state) => state.invoice.sortOrder);
  const errors = useAppSelector((state) => state.invoice.errors);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<EditDraft | null>(null);

  const statuses = React.useMemo(() => computeInvoiceStatuses(items), [items]);
  const selectedSet = React.useMemo(() => new Set(selectedItems), [selectedItems]);

  const { invalidIds, duplicateIds, totalAmount, selectedAmount } = React.useMemo(() => {
    const invalid: string[] = [];
    const duplicate: string[] = [];
    let total = 0;
    let selectedSum = 0;

    for (const item of items) {
      const status = statuses.get(item.id);
      if (status === InvoiceStatus.invalid || !!item.warnings?.length) {
        invalid.push(item.id);
      }
      if (status === InvoiceStatus.duplicate) {
        duplicate.push(item.id);
      }
      if (Number.isFinite(item.amount)) {
        total += item.amount;
        if (selectedSet.has(item.id)) {
          selectedSum += item.amount;
        }
      }
    }

    return {
      invalidIds: invalid,
      duplicateIds: duplicate,
      totalAmount: total,
      selectedAmount: selectedSum,
    };
  }, [items, statuses, selectedSet]);

  const visibleItems = React.useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const matchesKeyword =
        !normalizedKeyword ||
        [item.type, item.invoiceId, item.payer, item.receivingCompany, item.file.name].some(
          (value) => (value || "").toLowerCase().includes(normalizedKeyword)
        );
      if (!matchesKeyword) return false;
      if (statusFilter === "all") return true;
      if (statusFilter === InvoiceStatus.invalid) {
        return statuses.get(item.id) === InvoiceStatus.invalid || !!item.warnings?.length;
      }
      if (statusFilter === InvoiceStatus.duplicate) {
        return statuses.get(item.id) === InvoiceStatus.duplicate;
      }
      return true;
    });
  }, [items, keyword, statusFilter, statuses]);

  const visibleIds = React.useMemo(
    () => new Set(visibleItems.map((item) => item.id)),
    [visibleItems]
  );
  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every((item) => selectedSet.has(item.id));
  const someVisibleSelected =
    !allVisibleSelected && visibleItems.some((item) => selectedSet.has(item.id));

  const headerSort = (key: "TYPE" | "MODIFIED" | "AMOUNT") => {
    if (sortBy === key) dispatch(actions.sortOrder(sortOrder === "DESC" ? "ASC" : "DESC"));
    else dispatch(actions.sortBy(key));
  };

  const sortIcon = (key: "TYPE" | "MODIFIED" | "AMOUNT") =>
    sortBy === key ? (sortOrder === "DESC" ? "caret-down" : "caret-up") : "blank";

  const startEdit = (item: InvoiceItem) => {
    setEditingId(item.id);
    setDraft({
      type: item.type || "",
      date: item.time?.isValid() ? item.time.format("YYYY-MM-DD") : "",
      amount: Number.isFinite(item.amount) ? String(item.amount) : "",
      invoiceId: item.invoiceId || "",
      payer: item.payer || "",
      receivingCompany: item.receivingCompany || "",
    });
  };

  const saveEdit = () => {
    if (!editingId || !draft) return;
    const parsedAmount = draft.amount.trim() === "" ? NaN : Number(draft.amount.trim());
    const parsedTime = draft.date.trim()
      ? moment(draft.date.trim(), "YYYY-MM-DD", true)
      : moment.invalid();

    dispatch(
      actions.updateItem({
        id: editingId,
        patch: {
          type: draft.type,
          amount: Number.isFinite(parsedAmount) ? parsedAmount : NaN,
          time: parsedTime.isValid() ? parsedTime : moment.invalid(),
          invoiceId: draft.invoiceId,
          payer: draft.payer,
          receivingCompany: draft.receivingCompany,
        },
      })
    );
    setEditingId(null);
    setDraft(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  return (
    <div className={classNames(`${ns}-table`, "invoice-table", className)}>
      <div className="invoice-table-scroll">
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
              title="存在异常或识别不完整的发票（点击选中）"
              value={invalidIds.length}
              onClick={() => dispatch(actions.selects(invalidIds))}
            />
            <Marker
              className="duplicate"
              title="重复发票（点击选中重复项）"
              value={duplicateIds.length}
              onClick={() => dispatch(actions.selects(duplicateIds))}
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
            visibleItems.map((item) => {
              const isEditing = editingId === item.id && draft !== null;
              const status = statuses.get(item.id);

              if (isEditing && draft) {
                return (
                  <div
                    key={item.id}
                    className={classNames(`${ns}-table-row`, "invoice-row-editing", status)}
                  >
                    <div className="table-cols-1">
                      <InputGroup
                        small
                        value={draft.type}
                        placeholder="类型"
                        onChange={(e) => setDraft({ ...draft, type: e.currentTarget.value })}
                      />
                    </div>
                    <div className="table-cols-2">
                      <InputGroup
                        small
                        value={draft.date}
                        placeholder="YYYY-MM-DD"
                        onChange={(e) => setDraft({ ...draft, date: e.currentTarget.value })}
                      />
                    </div>
                    <div className="table-cols-3">
                      <InputGroup
                        small
                        value={draft.amount}
                        placeholder="金额"
                        onChange={(e) => setDraft({ ...draft, amount: e.currentTarget.value })}
                      />
                    </div>
                    <div className="table-cols-4">
                      <InputGroup
                        small
                        value={draft.receivingCompany}
                        placeholder="收款方"
                        onChange={(e) =>
                          setDraft({ ...draft, receivingCompany: e.currentTarget.value })
                        }
                      />
                    </div>
                    <div className="table-cols-5 memo">
                      <div>发票号：</div>
                      <InputGroup
                        small
                        value={draft.invoiceId}
                        placeholder="发票号码"
                        onChange={(e) => setDraft({ ...draft, invoiceId: e.currentTarget.value })}
                      />
                      <div>付款方：</div>
                      <InputGroup
                        small
                        value={draft.payer}
                        placeholder="付款方"
                        onChange={(e) => setDraft({ ...draft, payer: e.currentTarget.value })}
                      />
                      <div className="invoice-edit-actions">
                        <Button small intent="primary" icon="tick" text="保存" onClick={saveEdit} />
                        <Button small minimal icon="cross" text="取消" onClick={cancelEdit} />
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.id} className={classNames(`${ns}-table-row`, status)}>
                  <div className="table-cols-1">
                    <Checkbox
                      label={item.type}
                      checked={selectedSet.has(item.id)}
                      onChange={() => dispatch(actions.toggleSelect(item.id))}
                    />
                  </div>
                  <div className="table-cols-2">
                    {item.time?.isValid() ? item.time.format("YYYY-MM-DD") : "-"}
                  </div>
                  <div className="table-cols-3">
                    {Number.isFinite(item.amount) ? `￥${item.amount.toFixed(2)}` : "-"}
                  </div>
                  <div className="table-cols-4" title={item.receivingCompany}>
                    {item.receivingCompany || "-"}
                  </div>
                  <div className="table-cols-5 memo">
                    <div>发票号：</div>
                    <div title={item.invoiceId}>{item.invoiceId || "-"}</div>
                    <div>付款方：</div>
                    <div title={item.payer}>{item.payer || "-"}</div>
                    <div>文件名：</div>
                    <div className="invoice-file-row">
                      <button
                        type="button"
                        className="invoice-file-link"
                        title={item.file.name}
                        onClick={() => {
                          const url = URL.createObjectURL(item.file);
                          window.open(url, "_blank");
                          setTimeout(() => URL.revokeObjectURL(url), 60_000);
                        }}
                      >
                        {item.file.name}
                      </button>
                      <Button
                        minimal
                        small
                        icon="edit"
                        title="编辑发票信息"
                        aria-label="编辑发票信息"
                        onClick={() => startEdit(item)}
                      />
                    </div>
                    {!!item.warnings?.length && (
                      <div className="invoice-warning" title={item.warnings.join("；")}>
                        <Icon icon="warning-sign" size={12} /> {item.warnings.join("；")}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className={`${ns}-table-footer`}>
        <div className={`${ns}-table-row`}>
          <div className="table-cols-1">
            <Checkbox
              label="全选"
              disabled={!visibleItems.length}
              indeterminate={someVisibleSelected}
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
            <span>
              已选 {selectedItems.length} / {items.length} 张
              {selectedItems.length > 0 ? `（￥${selectedAmount.toFixed(2)}）` : ""}
            </span>
            <span>总计：￥{totalAmount.toFixed(2)}</span>
          </div>
        </div>
        {errors.length > 0 && (
          <div className="invoice-errors">
            <Icon icon="warning-sign" size={12} />
            <span className="invoice-errors-text">
              {errors.length > 1 ? `共 ${errors.length} 条错误，最近：` : ""}
              {errors[errors.length - 1]}
            </span>
            <Button
              minimal
              small
              icon="cross"
              text="清除"
              onClick={() => dispatch(actions.clearErrors())}
            />
          </div>
        )}
      </div>
    </div>
  );
}
