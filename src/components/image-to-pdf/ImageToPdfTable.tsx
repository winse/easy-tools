import React from "react";

import {
  Button,
  Divider,
  Icon,
  Menu,
  MenuDivider,
  MenuItem,
  Popover,
  Props,
} from "@blueprintjs/core";

import classNames from "classnames";
import { v4 as uuidv4 } from "uuid";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { ns } from "../../common/variables";
import { actions, ImageFile } from "../../features/image-to-pdf/imageToPdfSlice";

import "../_table.scss";
import "./_image-table.scss";

export interface IImageCellProps extends Props {
  index: number;
  total: number;
  item: ImageFile;
  preview?: (item: ImageFile) => void;
  deleteImage?: () => void;
  rotateImage?: () => void;
  moveBy?: (delta: -1 | 1) => void;
  reorder?: (oldIndex: number, newIndex: number) => void;
}

export function ImageCell({
  index,
  total,
  item,
  preview,
  deleteImage,
  rotateImage,
  moveBy,
  reorder,
}: IImageCellProps) {
  const imgRef = React.useRef<HTMLImageElement>(null);
  const [objectUrl, setObjectUrl] = React.useState("");
  const [dragging, setDragging] = React.useState(false);
  const [dragover, setDragover] = React.useState<false | "l" | "r">(false);

  React.useEffect(() => {
    const url = URL.createObjectURL(item.file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [item.file]);

  const style: React.CSSProperties = {
    transform: `rotate(${item.rotation}deg)`,
  };

  return (
    <div
      className={classNames("image-cell", "draggable", {
        "image-cell-dragover": !!dragover,
        "image-cell-dragover-before": dragover === "l",
        "image-cell-dragover-after": dragover === "r",
      })}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/order", String(index));
        setTimeout(() => setDragging(true), 0);
      }}
      onDragEnd={() => setDragging(false)}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const bounds = event.currentTarget.getBoundingClientRect();
        setDragover(event.clientX < bounds.x + bounds.width / 2 ? "l" : "r");
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setDragover(false);
        const oldIndex = event.dataTransfer.getData("text/order");
        if (oldIndex) {
          if (dragover === "l") reorder?.(Number(oldIndex), index);
          else if (dragover === "r") reorder?.(Number(oldIndex), index + 1);
        }
      }}
    >
      <button
        type="button"
        className={classNames("image-preview", { "dragging-hidden": dragging })}
        onClick={() => preview?.(item)}
        title="点击预览"
      >
        <img ref={imgRef} src={objectUrl} alt={item.file.name} draggable={false} style={style} />
      </button>
      <div className="title" title={item.file.name}>{item.file.name}</div>
      <div className="image-cell-actions">
        <Button
          minimal
          small
          icon="chevron-left"
          title="前移一位"
          aria-label="前移一位"
          disabled={index === 0}
          className={classNames({ "dragging-hidden": dragging })}
          onClick={() => moveBy?.(-1)}
        />
        <Button
          minimal
          small
          icon="chevron-right"
          title="后移一位"
          aria-label="后移一位"
          disabled={index === total - 1}
          className={classNames({ "dragging-hidden": dragging })}
          onClick={() => moveBy?.(1)}
        />
        <Button
          minimal
          small
          icon="eye-open"
          title="预览"
          aria-label="预览"
          className={classNames({ "dragging-hidden": dragging })}
          onClick={() => preview?.(item)}
        />
        <Button
          minimal
          small
          icon="image-rotate-right"
          title="旋转 90°"
          aria-label="旋转 90°"
          className={classNames({ "dragging-hidden": dragging })}
          onClick={() => rotateImage?.()}
        />
        <Button
          intent="danger"
          minimal
          className={classNames("delete-button", { "dragging-hidden": dragging })}
          small
          icon="minus"
          title="删除"
          aria-label="删除"
          onClick={() => deleteImage?.()}
        />
      </div>
    </div>
  );
}

function checkIcon(checked: boolean) {
  return checked ? "tick" : "blank";
}

export interface IImageToPdfTableProps extends Props {
  onFilesAdded?: (files: File[]) => void;
  onPreview?: (item: ImageFile) => void;
}

export function ImageToPdfTable({
  className,
  onFilesAdded,
  onPreview,
}: IImageToPdfTableProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dispatch = useAppDispatch();
  const files = useAppSelector((state) => state.imageToPdf.files);
  const sortBy = useAppSelector((state) => state.imageToPdf.sortBy);
  const sortOrder = useAppSelector((state) => state.imageToPdf.sortOrder);
  const [draggingFile, setDraggingFile] = React.useState(false);

  const hasSortBy = !!sortBy;

  return (
    <div
      className={classNames(`${ns}-table`, "image-to-pdf-table", className, {
        "file-dragover": draggingFile,
      })}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) {
          event.preventDefault();
          setDraggingFile(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDraggingFile(false);
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        setDraggingFile(false);
        const dropped = Array.from(event.dataTransfer.files).filter(
          (file) =>
            file.type.startsWith("image/") ||
            /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)
        );
        if (dropped.length) onFilesAdded?.(dropped);
      }}
    >
      <div className={`${ns}-table-body`}>
        <div className="image-list">
          {files.length === 0 ? (
            <div className="image-empty">
              <Icon icon="media" size={28} />
              <span>添加图片，或将图片拖拽到这里</span>
              <small>支持 PNG / JPG / WebP / GIF / BMP，可拖动或点击按钮调整顺序</small>
            </div>
          ) : (
            files.map((item, index) => (
              <ImageCell
                key={item.id}
                index={index}
                total={files.length}
                item={item}
                preview={onPreview}
                deleteImage={() => dispatch(actions.deleteFile(item.id))}
                rotateImage={() => dispatch(actions.rotate(item.id))}
                moveBy={(delta) => dispatch(actions.moveBy({ index, delta }))}
                reorder={(oldIndex, newIndex) =>
                  dispatch(actions.reorder({ oldIndex, newIndex }))
                }
              />
            ))
          )}
        </div>
      </div>

      <div className={`${ns}-table-footer`}>
        <div className={`${ns}-table-row`}>
          <Button
            minimal
            icon={<Icon icon="trash" size={12} />}
            text="清空"
            disabled={!files.length}
            onClick={() => dispatch(actions.clear())}
          />
          <Divider />
          <Button
            minimal
            icon={<Icon icon="plus" size={12} />}
            text="添加图片"
            onClick={() => inputRef.current?.click()}
          />
          <Popover
            placement="top"
            canEscapeKeyClose
            usePortal
            enforceFocus={false}
            modifiers={{ arrow: { enabled: false }, flip: { enabled: true } }}
            content={
              <Menu>
                <MenuItem
                  text="文件名"
                  icon={checkIcon(hasSortBy && sortBy === "NAME")}
                  onClick={() => dispatch(actions.sortBy("NAME"))}
                />
                <MenuItem
                  text="修改时间"
                  icon={checkIcon(hasSortBy && sortBy === "MODIFIED")}
                  onClick={() => dispatch(actions.sortBy("MODIFIED"))}
                />
                <MenuItem
                  text="类型"
                  icon={checkIcon(hasSortBy && sortBy === "TYPE")}
                  onClick={() => dispatch(actions.sortBy("TYPE"))}
                />
                <MenuItem
                  text="大小"
                  icon={checkIcon(hasSortBy && sortBy === "SIZE")}
                  onClick={() => dispatch(actions.sortBy("SIZE"))}
                />
                <MenuDivider />
                <MenuItem
                  text="升序"
                  disabled={!hasSortBy}
                  icon={checkIcon(sortOrder === "ASC")}
                  onClick={() => dispatch(actions.sortOrder("ASC"))}
                />
                <MenuItem
                  text="降序"
                  disabled={!hasSortBy}
                  icon={checkIcon(sortOrder === "DESC")}
                  onClick={() => dispatch(actions.sortOrder("DESC"))}
                />
              </Menu>
            }
          >
            <Button
              intent={hasSortBy ? "primary" : "none"}
              minimal
              icon={<Icon icon="sort" size={12} />}
              text="排序"
            />
          </Popover>

          <div className="table-cols-5">
            <span>合计：{files.length} 张</span>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        style={{ display: "none" }}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
        multiple
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          const selected = Array.from(event.currentTarget.files || []);
          if (selected.length) onFilesAdded?.(selected);
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}

export function toImageFiles(files: File[]): ImageFile[] {
  return files.map((file) => ({ id: uuidv4(), file, rotation: 0 }));
}
