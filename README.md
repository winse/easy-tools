# Easy Tools（轻工具箱）

纯浏览器端本地运行的便捷工具集合，文件不上传服务器，包含：

- **发票整理**：本地解析 PDF 发票（内嵌 CMap 支持离线中文解析）、自动去重、行内手动补录、CSV 明细导出与 A4 2 联 / 横向 4 联 / 原票排版打印。
- **图片转 PDF**：支持 PNG / JPG / WebP / GIF / BMP，自动纠偏 EXIF 方向，支持旋转、拖拽与按钮排序、三档画质压缩、合并导出或批量打包 ZIP。

线上地址：https://winse.github.io/easy-tools/

## 本地开发

需要 Node.js 18/20。

```bash
yarn install
yarn start
```

## 类型检查与测试

```bash
yarn typecheck
CI=true yarn test --watchAll=false
```

## 构建与发布

```bash
yarn build
```

启动和构建前会自动将 `pdfjs-dist/cmaps` 复制到 `public/cmaps`（构建产物输出到 `build/`，资源路径前缀为 `/easy-tools/`）。

推送到 `main` 分支后，GitHub Actions (`.github/workflows/deploy.yml`) 会自动执行类型检查、单元测试、构建并发布到 GitHub Pages。
