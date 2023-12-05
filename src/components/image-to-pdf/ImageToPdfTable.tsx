import React from "react";

import { Button, Divider, Icon, Menu, MenuDivider, MenuItem, Popover, Props } from "@blueprintjs/core";

import classNames from "classnames";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { ns } from "../../common/variables";
import { actions } from "../../features/image-to-pdf/imageToPdfSlice";

import "../_table.scss";
import "./_image-table.scss";

export interface IImageCellProps extends Props {
  index: number;
  file: File;

  deleteImage?: () => void;
  reorder?(oldIndex: number, newIndex: number): void;
}
export function ImageCell({ index, file, deleteImage, reorder }: IImageCellProps) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    const img = imgRef.current;
    if (img) {
      const rd = new FileReader();
      rd.readAsDataURL(file);
      rd.onloadend = function (e) {
        // URL.createObjectURL(blob)
        img.src = this.result as string;
      };
    }
  }, [file, imgRef.current]);

  // 用于拽动后隐藏内容
  const [dragging, setDragging] = React.useState(false);
  // 用于显示拖拽到的目标位置竖线的显示
  const [dragover, setDragover] = React.useState<false | "l" | "r">(false);

  return (
    <div
      className={classNames("image-cell", "draggable", {
        "image-cell-dragover": !!dragover,
        "image-cell-dragover-before": dragover === "l",
        "image-cell-dragover-after": dragover === "r",
      })}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/order", String(index));

        // 下一跳再改变，这样拖拽的ghost就是原本的内容
        setTimeout(() => {
          setDragging(true);
        });
      }}
      onDragEnd={(e) => {
        setDragging(false);

        if (!e.cancelable && e.dataTransfer.dropEffect == "move") {

        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";

        const card = e.currentTarget as HTMLElement;
        const bound = card.getBoundingClientRect();
        setDragover(e.clientX < bound.x + bound.width / 2 ? "l" : "r");
      }}
      onDragLeave={() => {
        setDragover(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();

        setDragover(false);

        try {
          const oldIndex = e.dataTransfer.getData("text/order");
          if (oldIndex) {
            if (dragover === "l") {
              reorder?.(Number(oldIndex), index);
            } else if (dragover === "r") {
              reorder?.(Number(oldIndex), index + 1);
            }
          }
        } catch (e) {
          // ignore
        }
      }}
    >
      <img ref={imgRef} draggable={false} />
      <div className="title">{file.name}</div>
      <Button
        intent="danger"
        className={classNames("delete-button", {"dragging-hidden" : dragging})}
        small
        icon={<Icon icon="minus" size={9} />}
        onClick={() => deleteImage?.()}
      ></Button>
    </div>
  );
}

function checkIcon(checked: boolean) {
  return checked ? "tick" : "blank";
}

export interface IImageToPdfTableProps extends Props {}
export function ImageToPdfTable({ className }: IImageToPdfTableProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const dispatch = useAppDispatch();
  const files = useAppSelector((state) => state.imageToPdf.files);

  const sortBy = useAppSelector((state) => state.imageToPdf.sortBy);
  const sortOrder = useAppSelector((state) => state.imageToPdf.sortOrder);

  const hasSortBy = !!sortBy;

  return (
    <div className={classNames(`${ns}-table`, className)}>
      <div className={`${ns}-table-body`}>
        <div className="image-list">
          {files.map((file, index) => (
            <ImageCell
              key={index}
              index={index}
              file={file}
              deleteImage={() => {
                dispatch(actions.deleteFile(index));
              }}
              reorder={(oldIndex, newIndex) => {
                dispatch(actions.reorder({ oldIndex, newIndex }));
              }}
            />
          ))}
        </div>
      </div>

      <div className={`${ns}-table-footer`}>
        <div className={`${ns}-table-row`}>
          <Button
            minimal
            icon={<Icon icon="trash" size={12} />}
            text="删除"
            onClick={() => {
              dispatch(actions.clear());
            }}
          />

          <Divider />

          <Button
            minimal
            icon={<Icon icon="plus" size={12} />}
            text="添加"
            onClick={() => {
              inputRef.current?.click();
            }}
          ></Button>

          <Popover
            placement="top"
            canEscapeKeyClose
            usePortal
            enforceFocus={false}
            modifiers={{
              arrow: { enabled: false },
              flip: { enabled: true },
            }}
            content={
              <Menu>
                <MenuItem
                  text="文件名"
                  icon={checkIcon(hasSortBy && sortBy === "NAME")}
                  onClick={() => {
                    dispatch(actions.sortBy("NAME"));
                  }}
                ></MenuItem>
                <MenuItem
                  text="修改时间"
                  icon={checkIcon(hasSortBy && sortBy === "MODIFIED")}
                  onClick={() => {
                    dispatch(actions.sortBy("MODIFIED"));
                  }}
                ></MenuItem>
                <MenuItem
                  text="类型"
                  icon={checkIcon(hasSortBy && sortBy === "TYPE")}
                  onClick={() => {
                    dispatch(actions.sortBy("TYPE"));
                  }}
                ></MenuItem>
                <MenuItem
                  text="大小"
                  icon={checkIcon(hasSortBy && sortBy === "SIZE")}
                  onClick={() => {
                    dispatch(actions.sortBy("SIZE"));
                  }}
                ></MenuItem>
                <MenuDivider />
                <MenuItem
                  text="升序"
                  disabled={!hasSortBy}
                  icon={checkIcon(sortOrder === "ASC")}
                  onClick={() => {
                    dispatch(actions.sortOrder("ASC"));
                  }}
                ></MenuItem>
                <MenuItem
                  text="降序"
                  disabled={!hasSortBy}
                  icon={checkIcon(sortOrder === "DESC")}
                  onClick={() => {
                    dispatch(actions.sortOrder("DESC"));
                  }}
                ></MenuItem>
              </Menu>
            }
          >
            <Button intent={hasSortBy ? "primary" : "none"} minimal icon={<Icon icon="sort" size={12} />} text="排序" />
          </Popover>
          
          <div className="table-cols-5">
            <span>合计：{files?.length}张</span>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        style={{ display: "none" }}
        type="file"
        accept=".png,.jpg,.jpeg"
        multiple
        onClick={(e) => e.stopPropagation()}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          dispatch(actions.append(Array.from(e.target.files!)));
        }}
      />
    </div>
  );
}
