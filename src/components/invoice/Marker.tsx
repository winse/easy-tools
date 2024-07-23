import { Button, Props } from "@blueprintjs/core";
import classNames from "classnames";

export interface IMarkerProps extends Props {
    title: string;
    className: string;

    value: number;
    onClick?: () => void;
}
export function Marker({ title, className, value, onClick }: IMarkerProps) {
    return (
        <Button minimal className={classNames("marker", className, value === 0 && "hidden")} title={title} onClick={onClick}>
            {value}
        </Button>
    );
}
