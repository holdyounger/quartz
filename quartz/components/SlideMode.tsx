import { QuartzComponent, QuartzComponentConstructor } from "./types"
// @ts-expect-error - inline script imported as string by the build loader
import script from "./scripts/slideMode.inline"

// 无可见 DOM：仅在正文页注入放映模式脚本。
// 注册到 componentRegistry 后，afterDOMLoaded 会被 componentResources 全局收集进 postscript。
// 参考 SearchHotkey：不碰 layout、不碰会被重装覆盖的插件 dist。
const SlideMode: QuartzComponent = () => null

SlideMode.afterDOMLoaded = script

export default (() => SlideMode) satisfies QuartzComponentConstructor
