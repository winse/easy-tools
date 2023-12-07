import { useMemo, useState } from "react";

import { Button, FocusStyleManager, Icon } from "@blueprintjs/core";

import classNames from "classnames";

import { ImageToPdfTool } from "./components/image-to-pdf/ImageToPdfTool";
import { InvoiceTool } from "./components/invoice/InvoiceTool";

import "./App.scss";

FocusStyleManager.onlyShowFocusOnTabs();

export default function App() {
    const tools = useMemo(() => [<InvoiceTool />, <ImageToPdfTool />], []);
    
    const [current, setCurrent] = useState<number>(0);

    return (
        <div className="application">
            <div className="tool-box">
                <div className="tool">{tools[current]}</div>
            </div>

            <div className="pager">
                <Button
                    minimal
                    icon={<Icon icon="chevron-left" size={64} />}
                    className={classNames({ hidden: current === 0 })}
                    onClick={() => setCurrent(Math.max(0, current - 1))}
                ></Button>
                <Button
                    minimal
                    icon={<Icon icon="chevron-right" size={64} />}
                    className={classNames({ hidden: current === tools.length - 1 })}
                    onClick={() => setCurrent(Math.min(tools.length - 1, current + 1))}
                ></Button>
            </div>
        </div>
    );
}
