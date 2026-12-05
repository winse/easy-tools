const fs = require("fs");
const path = require("path");

const srcDir = path.resolve(__dirname, "..", "node_modules", "pdfjs-dist", "cmaps");
const destDir = path.resolve(__dirname, "..", "public", "cmaps");

if (!fs.existsSync(srcDir)) {
  console.warn("[copy-cmaps] pdfjs-dist cmaps directory not found:", srcDir);
  process.exit(0);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });
console.log("[copy-cmaps] Copied pdfjs-dist cmaps to public/cmaps");
