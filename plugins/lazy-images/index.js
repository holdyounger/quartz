// lazy-images：给正文里所有 <img> 补上 loading="lazy" 与 decoding="async"。
//
// 背景：Quartz 渲染出的图片没有任何懒加载属性，长文里的截图（本站 public 里有 79MB PNG）
// 会在首屏一次性全部下载，导致文章页"刷新很慢"。本插件只改 hast 属性，不动内容和引用路径，
// 对原生懒加载浏览器（所有现代浏览器）立即生效，且不依赖任何第三方包。

function walk(node) {
  if (!node || typeof node !== "object") return
  if (node.type === "element" && node.tagName === "img") {
    const props = (node.properties ??= {})
    if (props.loading == null) props.loading = "lazy"
    if (props.decoding == null) props.decoding = "async"
  }
  const children = node.children
  if (Array.isArray(children)) {
    for (const child of children) walk(child)
  }
}

export function LazyImages() {
  return {
    name: "LazyImages",
    htmlPlugins() {
      return [
        () => (tree) => {
          walk(tree)
        },
      ]
    },
  }
}

export default LazyImages
