// SlideMode v2: 真正的 PPT 模式
// 一张幻灯片独占一屏，不滚动，居中大字号，翻页有过渡动画
// 触发：URL ?slide=true / 右下角按钮 / Ctrl+Shift+S
// 切页：h2 是分隔符（h2 之前的内容作为"封面"，每个 h2 + 到下一个 h2 之间作为一张）

const SLIDE_STYLE_ID = "__slide_v2_style"
const DECK_ID = "__slide_v2_deck"

let active = false
let deckEl: HTMLElement | null = null
let slides: HTMLElement[] = []
let cur = 0
let savedScrollY = 0
let originalArticleDisplay = ""
let keydownHandler: ((e: KeyboardEvent) => void) | null = null

const isTypingTarget = (t: EventTarget | null): boolean => {
  if (!(t instanceof HTMLElement)) return false
  return t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable
}

function injectStyles() {
  if (document.getElementById(SLIDE_STYLE_ID)) return
  const style = document.createElement("style")
  style.id = SLIDE_STYLE_ID
  style.textContent = `
    body.slide-v2-active {
      overflow: hidden !important;
      background: #0b0f14 !important;
    }
    body.slide-v2-active > :not(#${DECK_ID}):not(script):not(style):not(link) {
      display: none !important;
    }

    #${DECK_ID} {
      position: fixed; inset: 0; z-index: 9999;
      background: radial-gradient(ellipse at center, #1a2230 0%, #0b0f14 70%);
      color: #e8eef5;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
                   "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      overflow: hidden;
      user-select: none;
    }

    #${DECK_ID} .slide {
      position: absolute; inset: 0;
      display: none;
      flex-direction: column; justify-content: center; align-items: center;
      padding: 6vh 8vw;
      text-align: left;
      opacity: 0;
      transition: opacity 0.35s ease, transform 0.35s ease;
      transform: translateY(8px);
    }
    #${DECK_ID} .slide.active {
      display: flex;
      opacity: 1;
      transform: translateY(0);
    }
    #${DECK_ID} .slide-inner {
      max-width: 1100px; width: 100%;
      max-height: 100%;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      user-select: text;
      scrollbar-width: thin;
    }
    #${DECK_ID} .slide-inner::-webkit-scrollbar { width: 8px; }
    #${DECK_ID} .slide-inner::-webkit-scrollbar-thumb {
      background: rgba(255,255,255,0.18); border-radius: 4px;
    }
    #${DECK_ID} .slide h1, #${DECK_ID} .slide h2 {
      font-size: clamp(28px, 3.6vw, 56px);
      font-weight: 700; line-height: 1.25;
      margin: 0 0 0.6em 0;
      color: #fff;
      border: none;
      letter-spacing: -0.01em;
    }
    #${DECK_ID} .slide.cover h1, #${DECK_ID} .slide.cover h2 {
      text-align: center;
      font-size: clamp(36px, 5vw, 72px);
    }
    #${DECK_ID} .slide.cover .slide-inner { text-align: center; }
    #${DECK_ID} .slide p, #${DECK_ID} .slide li {
      font-size: clamp(16px, 1.5vw, 24px);
      line-height: 1.7; color: #cfd8e3;
      margin: 0.4em 0;
    }
    #${DECK_ID} .slide ul, #${DECK_ID} .slide ol {
      padding-left: 1.4em;
      margin: 0.4em 0;
    }
    #${DECK_ID} .slide li { margin: 0.5em 0; }
    #${DECK_ID} .slide strong { color: #fff; }
    #${DECK_ID} .slide em { color: #ffd166; font-style: normal; }
    #${DECK_ID} .slide code {
      background: rgba(255,255,255,0.08);
      padding: 0.1em 0.4em; border-radius: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.92em;
      color: #ffd166;
    }
    #${DECK_ID} .slide pre {
      background: rgba(0,0,0,0.45);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 8px;
      padding: 1em 1.2em;
      font-size: clamp(12px, 1.1vw, 18px);
      overflow-x: auto;
      max-height: 80vh;
      text-align: left;
    }
    #${DECK_ID} .slide pre code { background: none; padding: 0; color: #e8eef5; }
    #${DECK_ID} .slide img {
      max-width: 100%; max-height: 65vh;
      border-radius: 8px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    }
    #${DECK_ID} .slide table {
      border-collapse: collapse; width: 100%;
      font-size: clamp(13px, 1.2vw, 18px);
      margin: 0.6em 0;
    }
    #${DECK_ID} .slide th, #${DECK_ID} .slide td {
      border: 1px solid rgba(255,255,255,0.15);
      padding: 0.5em 0.8em;
      color: #cfd8e3;
    }
    #${DECK_ID} .slide th { background: rgba(255,255,255,0.06); color: #fff; }
    #${DECK_ID} .slide blockquote {
      border-left: 4px solid #ffd166;
      padding: 0.4em 0 0.4em 1em;
      margin: 0.8em 0;
      color: #aaa;
      font-style: italic;
    }
    #${DECK_ID} .slide a { color: #7cc7ff; text-decoration: none; }
    #${DECK_ID} .slide a:hover { text-decoration: underline; }
    #${DECK_ID} .slide hr {
      border: none; border-top: 1px solid rgba(255,255,255,0.15);
      margin: 1.2em 0;
    }

    /* 控制条 */
    #${DECK_ID} .slide-controls {
      position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 16px; align-items: center;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px; color: #888;
      user-select: none;
    }
    #${DECK_ID} .slide-controls button {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
      color: #ccc; padding: 4px 12px; border-radius: 4px;
      cursor: pointer; font-family: inherit; font-size: 13px;
    }
    #${DECK_ID} .slide-controls button:hover { background: rgba(255,255,255,0.12); color: #fff; }

    /* 进度条 */
    #${DECK_ID} .slide-progress {
      position: absolute; bottom: 0; left: 0; right: 0; height: 3px;
      background: rgba(255,255,255,0.05);
    }
    #${DECK_ID} .slide-progress > div {
      height: 100%; background: linear-gradient(90deg, #ffd166, #ff6b6b);
      transition: width 0.3s ease;
    }

    /* 退出按钮 */
    #${DECK_ID} .slide-exit {
      position: absolute; top: 16px; right: 16px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.12);
      color: #aaa; padding: 6px 14px; border-radius: 6px;
      cursor: pointer; font-size: 13px; font-family: inherit;
    }
    #${DECK_ID} .slide-exit:hover { background: rgba(255,80,80,0.15); color: #ff6b6b; }

    /* 提示 */
    #${DECK_ID} .slide-hint {
      position: absolute; bottom: 60px; left: 50%; transform: translateX(-50%);
      font-size: 12px; color: #555; text-align: center;
    }

    /* 右下角 toggle 按钮（非放映态） */
    .slide-toggle-btn {
      position: fixed; bottom: 20px; right: 20px; z-index: 50;
      background: rgba(0,100,180,0.85); color: #fff; border: 1px solid #3af;
      padding: 6px 14px; border-radius: 20px; cursor: pointer; font-size: 13px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      font-family: inherit;
    }
    .slide-toggle-btn:hover { background: rgba(0,130,220,0.95); }
    body.slide-v2-active .slide-toggle-btn { display: none !important; }
  `
  document.head.appendChild(style)
}

// Quartz v5 把正文包在 .markdown-preview-view 里，h2 不是 article 的直接子元素，
// 先定位真正的正文容器再按标题切张（顶层遍历会把整篇当成一张，这是"只有一页"的根因）
function getContentRoot(article: HTMLElement): HTMLElement {
  const wrapper = article.querySelector<HTMLElement>(":scope > .markdown-preview-view, :scope > .markdown-preview-scope")
  return wrapper ?? article
}

// 切张锚点：优先 h2；没有 h2 时用非开头的 h1；再退化到 h3
function pickSepTag(root: HTMLElement): string | null {
  if (root.querySelector("h2")) return "H2"
  const first = root.firstElementChild
  const h1s = Array.from(root.querySelectorAll("h1"))
  if (h1s.length >= 2 || (h1s.length === 1 && h1s[0] !== first)) return "H1"
  if (root.querySelector("h3")) return "H3"
  return null
}

// 把正文容器的 children 按锚点标题分组：
//   - 锚点之前的内容作为"封面"
//   - 每个锚点 + 到下一个锚点之间作为一张
function groupSlides(root: HTMLElement, sepTag: string): HTMLElement[][] {
  const groups: HTMLElement[][] = []
  let cur: HTMLElement[] = []
  for (const child of Array.from(root.children)) {
    const el = child as HTMLElement
    if (el.tagName === sepTag) {
      if (cur.length > 0) groups.push(cur)
      cur = [el]
    } else {
      cur.push(el)
    }
  }
  if (cur.length > 0) groups.push(cur)
  return groups
}

function buildDeck(article: HTMLElement): HTMLElement {
  const deck = document.createElement("div")
  deck.id = DECK_ID

  const root = getContentRoot(article)
  const sepTag = pickSepTag(root)
  const groups = sepTag ? groupSlides(root, sepTag) : [Array.from(root.children) as HTMLElement[]]
  groups.forEach((group, idx) => {
    const section = document.createElement("section")
    section.className = "slide" + (idx === 0 ? " cover" : "")
    section.dataset.idx = String(idx)

    const inner = document.createElement("div")
    inner.className = "slide-inner"
    // 把元素 clone 进去（不动原 article，退出时无缝恢复）
    group.forEach(el => inner.appendChild(el.cloneNode(true)))
    section.appendChild(inner)
    deck.appendChild(section)
  })

  // 退出按钮
  const exitBtn = document.createElement("button")
  exitBtn.className = "slide-exit"
  exitBtn.textContent = "Exit (Esc)"
  exitBtn.addEventListener("click", exitSlideMode)
  deck.appendChild(exitBtn)

  // 控制条
  const controls = document.createElement("div")
  controls.className = "slide-controls"
  const prev = document.createElement("button")
  prev.textContent = "← Prev"
  prev.addEventListener("click", () => go(cur - 1))
  const counter = document.createElement("span")
  counter.className = "slide-counter"
  const next = document.createElement("button")
  next.textContent = "Next →"
  next.addEventListener("click", () => go(cur + 1))
  controls.appendChild(prev)
  controls.appendChild(counter)
  controls.appendChild(next)
  deck.appendChild(controls)

  // 进度条
  const progress = document.createElement("div")
  progress.className = "slide-progress"
  progress.innerHTML = "<div></div>"
  deck.appendChild(progress)

  // 提示
  const hint = document.createElement("div")
  hint.className = "slide-hint"
  hint.textContent = "←/→ 翻页 · Home/End 跳首尾 · F 全屏 · Esc 退出"
  deck.appendChild(hint)

  return deck
}

function go(idx: number) {
  if (!deckEl || slides.length === 0) return
  if (idx < 0) idx = 0
  if (idx >= slides.length) idx = slides.length - 1
  slides[cur]?.classList.remove("active")
  cur = idx
  slides[cur]?.classList.add("active")
  // 更新页码
  const counter = deckEl.querySelector(".slide-counter")
  if (counter) counter.textContent = `${cur + 1} / ${slides.length}`
  // 更新进度条
  const bar = deckEl.querySelector(".slide-progress > div") as HTMLElement
  if (bar) bar.style.width = `${((cur + 1) / slides.length) * 100}%`
}

function enterSlideMode() {
  if (active) return
  const article = document.querySelector<HTMLElement>("article, .article")
  if (!article) {
    alert("未找到正文内容")
    return
  }
  // 没有任何可切分锚点且内容很少时提示
  const root = getContentRoot(article)
  const sepTag = pickSepTag(root)
  if (!sepTag && root.children.length < 3) {
    alert("本文缺少 h2/h1/h3 章节标题，不适合放映")
    return
  }

  injectStyles()
  savedScrollY = window.scrollY
  originalArticleDisplay = article.style.display

  // 构建 deck
  deckEl = buildDeck(article)
  document.body.appendChild(deckEl)
  slides = Array.from(deckEl.querySelectorAll<HTMLElement>(".slide"))
  cur = 0

  // 隐藏原 article，body 加激活类
  article.style.display = "none"
  document.body.classList.add("slide-v2-active")
  active = true

  // 全屏
  document.documentElement.requestFullscreen?.().catch(() => {})

  // 显示第一张
  go(0)

  // URL 同步
  const url = new URL(location.href)
  url.searchParams.set("slide", "true")
  history.replaceState(null, "", url)

  // 键盘
  keydownHandler = onKeydown
  document.addEventListener("keydown", keydownHandler)

  // 点击左右半屏翻页
  deckEl.addEventListener("click", (e) => {
    const target = e.target as HTMLElement
    // 点击控制条/按钮/链接/代码块时不翻页
    if (target.closest("button, a, .slide-controls, .slide-exit, pre, code")) return
    const x = e.clientX
    const w = window.innerWidth
    if (x < w * 0.3) go(cur - 1)
    else if (x > w * 0.7) go(cur + 1)
  })

  // 触摸滑动
  let touchStartX = 0
  deckEl.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX })
  deckEl.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX
    if (Math.abs(dx) < 50) return
    if (dx > 0) go(cur - 1)
    else go(cur + 1)
  })
}

function exitSlideMode() {
  if (!active || !deckEl) return
  // 移除 deck
  deckEl.remove()
  deckEl = null
  slides = []
  // 恢复 article
  const article = document.querySelector<HTMLElement>("article, .article")
  if (article) article.style.display = originalArticleDisplay
  document.body.classList.remove("slide-v2-active")
  active = false
  // 退出全屏
  document.exitFullscreen?.().catch(() => {})
  // 恢复滚动
  window.scrollTo(0, savedScrollY)
  // URL 清参数
  const url = new URL(location.href)
  url.searchParams.delete("slide")
  history.replaceState(null, "", url)
  // 解绑键盘
  if (keydownHandler) {
    document.removeEventListener("keydown", keydownHandler)
    keydownHandler = null
  }
}

function toggleSlideMode() {
  if (active) exitSlideMode()
  else enterSlideMode()
}

function onKeydown(e: KeyboardEvent) {
  if (isTypingTarget(e.target)) return
  if (!active) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "s") {
      e.preventDefault()
      toggleSlideMode()
    }
    return
  }
  switch (e.key) {
    case "ArrowRight":
    case "PageDown":
    case " ":
      e.preventDefault(); go(cur + 1); break
    case "ArrowLeft":
    case "PageUp":
      e.preventDefault(); go(cur - 1); break
    case "Home":
      e.preventDefault(); go(0); break
    case "End":
      e.preventDefault(); go(slides.length - 1); break
    case "Escape":
      e.preventDefault(); exitSlideMode(); break
    case "f":
    case "F":
      e.preventDefault()
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()
      else document.exitFullscreen?.()
      break
  }
}

function injectToggleButton() {
  if (!document.querySelector("article, .article")) return
  if (document.querySelector(".slide-toggle-btn")) return
  const btn = document.createElement("button")
  btn.className = "slide-toggle-btn"
  btn.textContent = "📽 Slide"
  btn.title = "放映模式 (Ctrl/Cmd+Shift+S)"
  btn.addEventListener("click", toggleSlideMode)
  document.body.appendChild(btn)
}

function setup() {
  injectStyles()
  injectToggleButton()
  // 全局快捷键监听（幂等：用 addCleanup 防重复）
  document.addEventListener("keydown", onKeydown)
  if (typeof window.addCleanup === "function") {
    window.addCleanup(() => {
      document.removeEventListener("keydown", onKeydown)
      exitSlideMode()
    })
  }
  // URL 自动触发
  const url = new URL(location.href)
  if (url.searchParams.get("slide") === "true") {
    setTimeout(enterSlideMode, 200)
  }
}

document.addEventListener("nav", () => {
  exitSlideMode()
  setTimeout(setup, 80)
})
setup()
