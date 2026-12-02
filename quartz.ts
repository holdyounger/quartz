import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { componentRegistry } from "./quartz/components/registry"
import SearchHotkey from "./quartz/components/SearchHotkey"

const config = await loadQuartzConfig()

// 注册本地搜索快捷键组件：其 afterDOMLoaded 脚本会被 componentResources 全局收集进 postscript，
// 无需加入 layout（不渲染 DOM），也不修改搜索插件 dist（重装不会被覆盖）。
componentRegistry.register("SearchHotkey", SearchHotkey, "local")

export default config
export const layout = await loadQuartzLayout()
