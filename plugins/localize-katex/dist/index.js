// localize-cdn（沿用 localize-katex 目录名）：把构建产物里的 CDN 引用改成本地 /static/ 资源。
//
// 背景：latex、graph、lightbox 组件会在页面里注入 jsdelivr 地址（katex 的 CSS 还是阻塞渲染的），
// 国内网络访问 jsdelivr 经常很慢甚至不可达，表现为"刷新半天不出来"。
// 这里在生成完成后统一改写 HTML/JS/CSS 中的引用，并把 quartz/static 下的本地副本复制进输出目录，
// 避免 fork 上游插件。

import fs from "node:fs"
import path from "node:path"

const RULES = [
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/katex@[^/]+\/dist\//g, "/static/katex/"],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/d3@[^/]+\/dist\/d3\.min\.js/g, "/static/vendor/d3.min.js"],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/pixi\.js@[^/]+\/dist\/pixi(?:\.min)?\.js/g, "/static/vendor/pixi.min.js"],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/viewerjs@[^/]+\/dist\/viewer\.min\.js/g, "/static/vendor/viewer.min.js"],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/viewerjs@[^/]+\/dist\/viewer\.min\.css/g, "/static/vendor/viewer.min.css"],
]

const REWRITABLE = new Set([".html", ".js", ".css"])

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

function rewriteTree(dir) {
  let changed = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      changed += rewriteTree(full)
      continue
    }
    if (!entry.isFile() || !REWRITABLE.has(path.extname(entry.name))) continue
    let text = fs.readFileSync(full, "utf8")
    if (!text.includes("cdn.jsdelivr.net")) continue
    const before = text
    for (const [pattern, replacement] of RULES) {
      text = text.replace(pattern, replacement)
    }
    if (text !== before) {
      fs.writeFileSync(full, text)
      changed += 1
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
      for (const name of ["katex", "vendor"]) {
        const dest = path.join(outputDir, "static", name)
        if (!fs.existsSync(dest)) copyDir(path.resolve("static", name), dest)
      }
      const changed = rewriteTree(outputDir)
      console.log(`Localized CDN references in ${changed} output files`)
      return []
    },
  }
}

export default LocalizeKatex
