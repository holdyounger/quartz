// localize-katex：把构建产物里的 KaTeX CDN 链接改成本地 /static/katex/*，并把静态资源复制进输出目录。
//
// 背景：latex 插件在 <head> 注入 https://cdn.jsdelivr.net/npm/katex@x/dist/katex.min.css，
// 这是阻塞渲染的样式表；在国内网络下 jsdelivr 经常很慢或不可达，导致整页等待。
// 静态资源放在 quartz/static/katex（katex.min.css + fonts + copy-tex.min.js），
// Quartz 不会自动搬运它们，因此本插件在生成完成后复制资源并统一改写 HTML 引用，
// 避免 fork 整个 latex 插件。

import fs from "node:fs"
import path from "node:path"

const CDN_PATTERN = /https:\/\/cdn\.jsdelivr\.net\/npm\/katex@[^/]+\/dist\//g
const LOCAL_BASE = "/static/katex/"

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return false
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name)
    const to = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDir(from, to)
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to)
    }
  }
  return true
}

function rewriteHtmlFiles(dir) {
  let changed = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      changed += rewriteHtmlFiles(full)
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      const html = fs.readFileSync(full, "utf8")
      if (html.includes("cdn.jsdelivr.net/npm/katex@")) {
        fs.writeFileSync(full, html.replace(CDN_PATTERN, LOCAL_BASE))
        changed += 1
      }
    }
  }
  return changed
}

export const LocalizeKatex = () => {
  return {
    name: "LocalizeKatex",
    async emit(ctx) {
      const outputDir = path.resolve(ctx.argv.output ?? "public")
      if (!fs.existsSync(outputDir)) return []
      const assetsSrc = path.resolve("static/katex")
      const assetsDest = path.join(outputDir, "static", "katex")
      if (!fs.existsSync(path.join(assetsDest, "katex.min.css"))) {
        copyDir(assetsSrc, assetsDest)
      }
      const changed = rewriteHtmlFiles(outputDir)
      console.log(`Localized KaTeX references in ${changed} HTML files`)
      return []
    },
  }
}

export default LocalizeKatex
