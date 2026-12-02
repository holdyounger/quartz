import { QuartzComponent, QuartzComponentConstructor } from "./types"
// @ts-expect-error - inline script imported as string by the build loader
import script from "./scripts/searchHotkey.inline"

// 无可见 DOM：仅用于在全局 postscript 中注入搜索快捷键增强脚本。
// 注册到 componentRegistry 后，componentResources 会收集其 afterDOMLoaded，
// 因此无需加入 layout 即可在所有页面生效，且不触碰会被重装覆盖的插件 dist。
const SearchHotkey: QuartzComponent = () => null

SearchHotkey.afterDOMLoaded = script

export default (() => SearchHotkey) satisfies QuartzComponentConstructor
