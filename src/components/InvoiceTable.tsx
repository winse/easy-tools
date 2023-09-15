import { Button, Checkbox, Divider, Expander, Icon, Props } from "@blueprintjs/core";

import classNames from "classnames";

import "./_invoice-table.scss";

export interface IInvoiceTableProps extends Props {}
export function InvoiceTable({ className }: IInvoiceTableProps) {
  return (
    <div className={classNames("invoice-table", className)}>
      <div className="invoice-table-head invoice-table-row">
        <div className="table-cols-1">
          <span>类型</span>
          <Icon icon="caret-down" size={12} />
        </div>
        <div className="table-cols-2">
          <span>开票时间</span>
          <Icon icon="caret-down" size={12} />
        </div>
        <div className="table-cols-3">金额</div>
        <div className="table-cols-4">收款方信息</div>
        <div className="table-cols-5">其他信息</div>
        <div>
          <Button minimal icon={<Icon icon="refresh" size={12} />} text="刷新列表" />
        </div>
      </div>
      <div className="invoice-table-body">
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-03-25</div>
          <div className="table-cols-3">￥253.88</div>
          <div className="table-cols-4">小米通讯技术有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="其他" />
          </div>
          <div className="table-cols-2">2023-06-21</div>
          <div className="table-cols-3">￥40.00</div>
          <div className="table-cols-4">武汉木仓科技股份有限公司</div>
          <div className="table-cols-5">付款方：广州大头科技有限公司</div>
        </div>
      </div>
      <div className="invoice-table-footer">
        <div className="invoice-table-row">
          <div className="table-cols-1">
            <Checkbox label="全选" />
          </div>
          <Divider />
          <Button minimal icon={<Icon icon="timeline-line-chart" size={12} />} text="数据报表" />
          <Button minimal icon={<Icon icon="trash" size={12} />} text="删除" />
          <div className="table-cols-5">
            <span>已选中34张</span>
            <span>合计：￥3155.96</span>
          </div>
        </div>
      </div>
    </div>
  );
}
