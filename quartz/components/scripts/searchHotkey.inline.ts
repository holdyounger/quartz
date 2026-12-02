// 搜索框快捷键增强：/ 唤起搜索 + 按钮上的快捷键提示徽标
// 说明：Ctrl/Cmd+K 由搜索插件内置提供，这里不重复实现，只补 / 键与提示。

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  )
}

function setup() {
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)
  const hint = isMac ? "⌘ K" : "Ctrl K"

  // 给搜索按钮加快捷键徽标（幂等：SPA 多次 setup 不重复插入）
  document.querySelectorAll<HTMLElement>(".search > .search-button").forEach((button) => {
    if (button.querySelector(".search-kbd-hint")) return
    const kbd = document.createElement("kbd")
    kbd.className = "search-kbd-hint"
    kbd.textContent = hint
    kbd.setAttribute("aria-hidden", "true")
    button.appendChild(kbd)
  })

  // 监听器绑定到固定函数引用，addEventListener 天然幂等，重复 setup 不会叠加。
  // window.addCleanup 由 SPA router 脚本定义，其加载顺序可能晚于本脚本，故做存在性检查。
  document.addEventListener("keydown", onKeydown)
  if (typeof window.addCleanup === "function") {
    window.addCleanup(() => document.removeEventListener("keydown", onKeydown))
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return
  if (isTypingTarget(e.target)) return

  const button = document.querySelector<HTMLElement>(".search > .search-button")
  if (!button) return

  // 已经打开则不再触发（避免重置已输入内容）
  const container = button.parentElement?.querySelector(".search-container")
  if (container?.classList.contains("active")) return

  e.preventDefault()
  button.click()
}

document.addEventListener("nav", setup)
setup()
