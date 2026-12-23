import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { componentRegistry } from "./quartz/components/registry"
import SearchHotkey from "./quartz/components/SearchHotkey"
import SlideMode from "./quartz/components/SlideMode"

const config = await loadQuartzConfig()

// 本地增强组件：afterDOMLoaded 脚本会被 componentResources 全局收集进 postscript，
// 无需加入 layout（不渲染 DOM），也不触碰会被重装覆盖的插件 dist。
componentRegistry.register("SearchHotkey", SearchHotkey, "local")
componentRegistry.register("SlideMode", SlideMode, "local")

export default config
export const layout = await loadQuartzLayout()
