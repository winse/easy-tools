# Easy Tools

浏览器端的便捷工具集合，包含图片转 PDF、发票整理与打印等功能。

线上地址：https://winse.github.io/easy-tools/

## 本地开发

需要 Node.js 20（本地 Node 16/18 也可运行）。

```bash
yarn install
yarn start
```

## 构建

```bash
yarn build
```

构建产物输出到 `build/`，资源路径前缀为 `/easy-tools/`，用于 GitHub Pages。

## 发布

推送到 `main` 分支后，GitHub Actions (`.github/workflows/deploy.yml`) 会自动构建并发布到 GitHub Pages。仓库的 Pages 源需设置为 **GitHub Actions**。
