# KIRA:NOVE 浏览器插件

智能浏览器增强扩展 — 无侵入式功能扩展

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?style=flat-square)](https://chrome.google.com/webstore)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-green?style=flat-square)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?style=flat-square)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square)](https://www.typescriptlang.org/)

## 技术栈

- **框架**: Vue 3 + TypeScript + Vite
- **状态管理**: Pinia
- **UI**: Element Plus
- **隔离方案**: Shadow DOM
- **扩展标准**: Chrome Extension Manifest V3
- **AI**: DeepSeek API (含独立 Node 服务)

## 快速开始

```bash
# 安装依赖
npm install

# 构建扩展
npm run build
```

构建时可以通过 `.env` 控制扩展页面是否打包。页面开关同时控制 Rollup 入口和 Manifest 声明，避免生成无效页面引用；默认值均为 `true`：

```env
VITE_BUILD_POPUP=false
VITE_BUILD_OPTIONS=true
VITE_BUILD_SIDEPANEL=false
VITE_BUILD_DEVTOOLS=false
```

支持的变量：`VITE_BUILD_POPUP`、`VITE_BUILD_OPTIONS`、`VITE_BUILD_SIDEPANEL`、`VITE_BUILD_DEVTOOLS`。设置为 `false` 后，对应页面不会加入构建产物，Manifest 中也不会声明该页面。

扩展加载: 打开 `chrome://extensions` → 开启开发者模式 → 加载已解压的扩展程序 → 选择 `dist` 文件夹

### 页面快速导航

- 构建后的 `dist/pages/index.html` 提供扩展页面快速跳转入口；按当前 Manifest 配置显示已启用的 Popup、设置、侧边栏和 DevTools 页面。
- “一日公园”是独立的 3D 场景体验页，可用 `npm run dev:hero` 在开发模式打开，构建后可从快速导航页进入。

### 一日公园体验

- 体验入口：开发时运行 `npm run dev:hero`，或在构建后的 `dist/pages/index.html` 中选择“一日公园”。
- 当前阶段为性能与交付：三只鸟按滚动时间在 09:00 后分批从画外飞入、落地，并在 16:00 后分批飞离；飞行路径直接由时间进度计算，反向滚动可复现。
- 氛围层包含昼夜界面色调、分层入场动效与滚动后淡出的提示；油画场景包含木质长椅与低多边形树冠。日月已提高并放大，地面使用粗糙不反光的土色材质，时钟位置略上移。
- 移动端关闭实时阴影并按视口缩放场景；无法启用 WebGL 时显示说明。页面底层使用连续的油画色彩与笔触纹理作为背景，3D 画布透明叠加前景；减少动态效果时鸟类在地面静止，界面动效降到最低。像素网格保持为未启用的可选点缀。
- 太阳、月亮、星点、天空染色和光照按同一个 0–1 时间进度变化；标题、时间与进度所在容器保持透明。
- 页面底层使用连续的油画色彩与笔触纹理作为背景，3D 画布透明叠加前景；减少动态效果时鸟类静止，界面动效降到最低。像素网格保持为未启用的可选点缀。
- 整体美术方向采用克制的油画质感，后续公园模型与环境细节也应延续手绘笔触和柔和色彩。
- 页面保留约 700vh 滚动空间；开启 `prefers-reduced-motion` 时 Lenis 会关闭平滑惯性，时间仍跟随滚动更新。
- 打开页面时按本机当前时间初始化；从打开或手动滚动设定时间起，每 60 秒推进一分钟。滚动手动设定时间后，自动计时从新时间重新等待 60 秒；时间循环仍以 07:00 为起点。
- 天气支持晴天、阴天、雷雨、下雪和大风。页面打开时自动随机选择一种天气，可通过天气选择器手动切换，也可重新选择随机天气；油画云层、色调与雾光会随天气改变，雷雨和降雪使用场景粒子表现，大风会带动树冠与云层。小鸟只在晴天出现；下雪时树冠表面和长椅上会积雪。减少动态效果设置下会停用持续动画。

## 测试

项目使用 [Vitest](https://vitest.dev/) + [happy-dom](https://github.com/capricorn86/happy-dom) + React Testing Library 进行单元测试和组件测试。

Popup 设置页提供调试模式开关，并将状态保存到 `extensionSettings.debugMode`。开启后显示 `log`、`info`、`debug` 等日志；`warn` 和 `error` 始终输出。

WebMCP 的 AI 工具循环会在每次续问中重申当前任务原文，并带上本轮工具结果，避免模型只汇报结果而漏做用户要求的页面操作。旧对话按完整轮次保留最近约 16,000 字符，单条工具结果传给模型时最多 6,000 字符，避免上下文无限增长。

```bash
# 运行测试
npm test

# 进入 watch 模式
npx vitest

# 指定测试文件
npx vitest run test/react-Aladdin.spec.tsx
npx vitest run test/content-feature-manager.spec.ts
```

### 测试框架说明

- **Vitest**：与 Vite 深度集成的下一代测试框架，速度极快，完全兼容 Jest API
- **Vue Test Utils**：Vue 官方推荐的组件测试库，提供 `mount`/`shallowMount` 方法来渲染和交互组件
- **happy-dom**：轻量级 DOM 模拟环境，替代 jsdom 以获得更好的性能

### 测试基础设施

- `vitest.config.ts` — 独立的 Vitest 配置，复用 `@` 路径别名、启用 Vue SFC 支持和 happy-dom 环境
- `test/setup.ts` — 全局 setup，注入 `maLogger`、`chrome.*` API、`requestIdleCallback` 等 chrome 扩展运行时依赖
- `test/**/*.spec.ts` — 测试用例目录

### 已覆盖模块

| 模块                                            | 测试文件                       | 类型     | 用例数 |
| ----------------------------------------------- | ------------------------------ | -------- | ------ |
| `src/utils/element-control.ts`                  | `test/element-control.spec.ts` | 单元测试 | 91     |
| `src/pages/popup/composables/useDomainState.ts` | `test/useDomainState.spec.ts`  | 单元测试 | 15     |
| `src/pages/popup/views/BookmarkPage.vue`        | `test/BookmarkPage.spec.ts`    | 组件测试 | 36     |
| `src/message/index.ts`                          | `test/message.spec.ts`         | 单元测试 | 32     |

## 核心功能

### AI 主动对话

- 侧边栏启用期间，AI 会以随机 0–10 分钟间隔结合当前时间和对话记忆生成简短开场白，并写入对应角色的对话历史。
- 新消息通过 dock 滑出 2 秒提醒，不会自动打开聊天窗口；AI 配置不可用或生成失败时会使用本地问候模板。
- 禁用侧边栏会停止主动对话定时器；页面刷新后重新计时。

### 广告拦截

- Popup 的“拦截”页会启动页面点选模式；点击广告元素后，使用滑块在当前元素到父元素之间调整拦截区域。
- 选中区域使用外边框和阴影实时高亮，并显示区域尺寸；点击“确定拦截”后立即隐藏元素。
- 支持隐藏元素，或替换为图片/GIF、文字和经过安全过滤的自定义 HTML；图片/GIF 可直接上传不超过 2MB 的本地文件，文字/HTML 填写替换内容。
- 规则保存在网页 `localStorage` 的 `kria-nove:ad-block-rules` 键中，包含 XPath、可选 `id`、标签、类名、域名和创建时间。
- 页面刷新或动态插入广告后，内容脚本会自动读取规则并重新隐藏匹配元素。
- 内容脚本在 `document_start` 阶段先运行轻量规则应用器，再加载完整交互模块，减少页面首屏闪现。
- 广告拦截器默认关闭，只有在 Popup“设置 → 功能设置”中开启后，规则应用和“拦截”页按钮才会生效。
- 广告拦截的页面点选、层级调整和确认弹窗集中在 `src/apps/adBlocker/App.tsx`；`adBlocker.ts` 只处理规则生成、持久化、定位与生效。

### 内容脚本功能配置

- `Radius`、`MRIA`、`QA Pro`、`Teach`、`蓝湖`、`Portainer` 和 `禅道` 内容脚本支持网页内功能注册和独立开关。
- 首次进入未保存过配置的内容脚本页面时，面板默认关闭全部功能并引导用户配置。
- 使用 `Ctrl+Shift+K`（macOS 使用 `Command+Shift+K`）打开当前页面的配置面板。
- 配置保存在当前网页的 `localStorage`，键名为 `kria-nove:content-script-config:{contentScriptId}`；保存配置后重新启用功能需要刷新页面。
- 支持路由重启的功能会在 SPA 路由变化时先清理自身，再重新等待当前页面元素；其他功能不受影响。

### 自定义组件展示页

- 独立组件展示页以四列照片墙浏览 React 组件，卡片高度随预览内容变化并支持纵向滚动
- 展示基础组件、Jungle-knot、Loading（Flower、Point、Ring Disc）、Text（含 Text Scramble）、Arknights、Special 和 Switch 系列，卡片内可直接体验交互与动画；Character Sphere 按原模板生成字符粒子、旋转、渐隐及漂散效果，支持设置颜色和字符数组，并可通过滑块调整球体半径与透视缩放；Signal Glitch Card 每隔数秒短暂闪现锯齿信号波与扫描撕裂，Aladdin 展示快慢双速的鼠标驱动斜切镜像文字，Push Particles 展示受鼠标推动的动态粒子连线，Animated Weather Icons 展示六种天气动画，Menu Button 展示带键盘操作和逐项入场动画的快捷菜单，CSS Doodle Particles 使用本地 css-doodle 引擎展示原始 3D 爱心光点效果，Ring Disc Loading 组合旋转环与圆盘动效，Sliced Text 展示错位裁切标题，Accessible Select 提供键盘可操作的下拉选择，Magnetic Buttons 提供三个随指针移动的彩色图标，Static404 使用响应式路径故障告示布局，Animate403 逐字输出终端错误信息，Radar 展示动态扫描和双模式切换，Interactive Gradient 展示鼠标驱动的多层渐变
- Special 系列包含单行/多行动画搜索框和 3D 轮播；轮播支持方向键、滚轮及触控切换
- 点击组件标题可查看组件介绍、源码位置和公开属性；属性详情按名称与描述、编辑控件、属性类型三列排列，输入框与用法模板会同步展示组件墙预览的初始值，编辑后同步为实时值；`Text Scramble` 的 `phrases` 可按每行一条在线编辑；事件回调（`onXXX`）不提供输入框，但会以空值占位保留在用法模板中；时间轴、3D 轮播等宽组件在详情弹窗中使用全宽预览
- 入口为 `src/pages/components.html`，开发模式下可直接访问 `/pages/components.html`

### AI 智能助手

- 集成 DeepSeek 对话能力，基于当前页面上下文提供智能建议
- AI 终端的「后端代理 / 自定义」是全局互斥开关：切换后立即保存，扩展内共用的模型生成链路（聊天、工具续问、主动对话等）都会读取该模式。后端代理先检查 `memory-server` 的 `/health`，再通过 `/api/v1/chat` 流式转发，并使用后端配置的模型 ID；普通聊天图片会以内联 OpenAI-compatible 格式发送。代理模式不使用 DeepSeek 专用 `file_id` 上传，因此主动对话的截图捕获工具暂不启用；后端离线时不会回退到模型直连。自定义模式保留原来的模型提供商、模型 ID、API 地址、密钥和系统 Prompt 配置；旧配置默认使用自定义模式。
- 支持 Ollama 本地 OpenAI-compatible API：在模型配置中选择 Ollama，API Base URL 默认是 `http://localhost:11434/v1`，模型 ID 填写 `ollama list` 显示的名称（如 `qwen2.5:7b`），无需 API Key。确保 Ollama 服务已启动；如果浏览器报告 CORS 错误，请配置 Ollama 的 `OLLAMA_ORIGINS` 允许扩展来源后重启服务。
- 支持流式响应，会话持久化
- 首次发起 DeepSeek 请求且本地没有凭证时，扩展会打开 `chat.deepseek.com` 等待用户登录；登录成功后读取页面令牌及包含 HttpOnly 项的 Cookies，并保存到 `chrome.storage.local` 的 `ai_assistant_config` 中供后续请求使用。
- DeepSeek 登录初始化最长等待 5 分钟；凭证获取成功后授权标签页会自动关闭，不再回退到扩展内置的默认令牌或 Cookies。

### AI 记忆系统与后端探针

- 记忆读写统一走 `src/services/memory` 的统一门面；首次调用时先探测 `GET /health`。
- 探针通过 → 身份、条目、检索、上下文、observe、短期摘要与导入导出全部请求 `memory-server`；探针失败 → 自动回退到原有的 `chrome.storage.local` 本地实现，本地行为保持不变。
- 探针结果带缓存：健康 30 秒、失败 10 秒，避免后端离线时反复超时；并发调用会复用同一次探针。
- 后端业务请求发生网络中断或 5xx 时，本次调用立即回退本地，并把探针标记为失败，后续直接走本地。
- 对话记忆按用户发送消息时的时间记录；普通聊天与后台主动聊天都选取最近 24 小时内最新的 5 个对话片段，按发生顺序注入并保留片段内完整内容。表情包搜索结果不会单独写入记忆。
- 记忆管理页可切换到「词频球」查看当前角色的记忆词频；使用浏览器中文词语分词、常见虚词过滤及本地词表校正来统计全部记忆条目，再按词频加权字符球中词项的出现概率。
- 后端配置保存在 `chrome.storage.local`：`memoryBackendBaseUrl`（默认 `http://127.0.0.1:8790`）与可选的 `memoryBackendApiToken`；设置令牌后业务请求会同时携带 `Authorization: Bearer` 与 `X-API-Key`。
- 设置页首页的 HUD 信号牌跟随探针状态（彩蛋）：后端在线显示 `SIGNAL ACQUIRED`，离线显示 `SIGNAL LOST`，每 30 秒自动刷新。
- 记忆管理页在后端在线时提供「迁移本地到后端」按钮：把浏览器 `chrome.storage` 中的全部角色记忆（身份/条目/短期摘要）一键发送到后端，支持合并/替换两种模式，不删除本地数据。
- 注意：项目使用 React 19，antd 静态方法（`Modal.confirm` / `message.*`）依赖 `@ant-design/v5-patch-for-react-19` 补丁，已在 options 入口引入；新增使用静态方法的页面入口时同样需要引入该补丁。

### 网页工具（WebMCP）

- 侧边栏“网页工具”页会发现当前网页及 iframe 注册的 WebMCP 工具，工具卡片会标明 frame，支持 JSON 参数手动执行。
- AI 助手可以按工具 Schema 发起自动函数调用，并将结果带回对话；工具名包含 frame 信息以区分不同 frame 中的同名工具。
- 自动函数调用支持 DeepSeek 内置网页会话、OpenAI、Ollama 或其他 OpenAI-compatible API；DeepSeek 网页会话通过工具协议 Prompt 执行 WebMCP，无需 API Key（DeepSeek 配置中的 API Key 不参与该链路）。Anthropic 和 Google 链路暂不支持此功能。
- 内置 MCP 工具与文本分开处理：工具在后台执行后，除“设置下次主动消息间隔”和“设置好感度”外，执行结果会交回模型续问；这两个状态工具只更新状态，不触发结果续问。
- AI 可自动执行网页注册的工具。请仅在信任该网页及其工具时使用。

### 隐藏成就

- 成就状态保存在扩展本地，不上传网页内容、AI 会话、Cookie、密码或完整 URL。
- MVP 覆盖浮动球拖拽、光谱效果、文本工具、书签和图片 ZIP 下载五类探索行为。
- Popup 新增“成就”入口；未解锁成就只展示模糊提示和范围进度，解锁后显示成就说明。
- 成就事件由 `src/services/achievements/` 统一处理，支持跨组件去重、持久化和低动效环境。

### 文本选择增强

- 选中文字弹出工具栏：复制、搜索、翻译、书签、AI 分析、留言
- 工具栏、翻译面板、替换弹窗和留言浮层采用统一的轻量浮层样式，支持键盘焦点与低动效偏好

### 收藏当前站点

- 网页右键菜单提供“收藏当前站点”，保存当前页面 URL、标题和 favicon；同一 URL 重复收藏时会更新信息而不会产生重复卡片。
- 侧边悬浮菜单中的“收藏站点”打开纵向循环滚动卡片列表，悬停时暂停滚动，点击卡片即可在新标签页打开站点。
- 收藏数据保存在扩展 `chrome.storage.local` 的 `favoriteSites` 键中。

### 鼠标拖尾

- Popup 设置页可开启页面鼠标拖尾，移动时生成随机音符，点击时触发少量音符爆发效果

### 磁吸指针

- `src/components/MagneticPointer.tsx` 提供 React 版磁吸指针，可通过 `color`、`size` 和 `cssSelector` 配置颜色、初始尺寸及悬停目标，也可通过 `children` 自定义展示内容

### 环形导航

- `src/components/NavigationCircle.tsx` 提供 React 版七节点环形导航，支持悬停预览、点击选择和进场动画

### 菜单自动点击工具

- 菜单工具支持打开 `AutoClick` 连点器，录制页面点击坐标后按统一间隔循环播放
- 录制期间会在当前光标位置显示十字线和 `clientX` / `clientY`，悬停按钮时显示按钮轮廓并让十字线避开按钮内部
- `src/modules/menu/tools/AutoClick.vue` 已压缩为约 50% 尺寸，更适合悬浮在页面上辅助操作

### Popup 锚点管理

- Popup 顶部导航改为紧凑分段样式，保留原有图标并增加文字标签、选中态和键盘焦点反馈，便于在小窗口内快速识别功能入口
- 锚点页使用紧凑布局，搜索、导入、导出和列表操作都适配浏览器扩展的小窗口宽度
- `src/pages/popup/views/TableContainer.vue` 支持 `density`、`sectionGap`、`contentGap`、`heroGap`、`rightMaxWidth` 等公共布局参数，页面可按需要复用同一头部/内容容器

### Popup 动态令牌

- Popup 新增“令牌”标签页，在扩展本地生成 TOTP 动态码，不依赖后端服务
- 令牌数据保存到 `chrome.storage.local`；新增表单提交后会清空输入框
- 支持粘贴 `otpauth://totp/...` 链接，也支持手动填写发行方、账户和 Base32 secret
- 支持上传二维码图片，通过 `jsqr` 解析出 `otpauth://totp/...` 后填入表单
- 倒计时每秒刷新，到达周期边界后自动生成新动态码

### 后台页签脚本执行

- 后台脚本监听 `CREATE_TAB_WITH_SCRIPT` 消息，可新建页签并在目标页面开始加载后立即注入扩展内脚本
- `payload.url` 仅支持 `http` / `https` 页面，`payload.scriptPath` 建议使用 `file-map` key，例如 `js/runtime/bookmark-highlight`
- 后台会自动解析构建后的真实脚本路径；如果 `file-map` 尚未由内容脚本同步，会懒加载 `file-map.json`

### DOM 结构提取

- `src/runtime/dom-structure-extractor.ts` 可注入当前网页，提取 title、url、语义区块、标题层级、表单字段、图片 alt/id/title 以及裁剪后的 DOM 树，输出适合 AI 理解的 Markdown 和 JSON

### 等待动态元素

内容脚本可使用 `waitForSelector` 等待异步渲染的元素：

```ts
const [elements, cleanup] = await waitForSelector({
  selector: ".target",
  once: true,
  timeout: 10_000,
  callback: (element) => element.classList.add("ready"),
});

// 不再需要监听时可手动清理 observer、定时器和 iframe load 监听。
cleanup();
```

该函数默认使用 `MutationObserver`，并在需要时按 `interval` 合并检查；设置 `useMutationObserver: false` 会退回轮询。`maxWaitTimes` 会限制检查次数，`timeout` 会限制总等待时间，`signal` 可用于取消等待。选择器数组会合并去重，非法选择器会直接 reject。

- 注入后会把 Markdown 摘要打印到控制台并尝试复制到剪贴板，同时暴露 `window.extractDomStructure(options)` 和最近一次结果 `window.lastDomStructureSummary`
- 常用参数：`rootSelector` 指定根节点，`maxDepth` 控制层级深度，`maxChildrenPerNode` 控制每层子节点数量，`includeHidden` 控制是否包含隐藏元素

```typescript
await chrome.runtime.sendMessage({
  type: "CREATE_TAB_WITH_SCRIPT",
  target: "background",
  payload: {
    url: "https://example.com",
    scriptPath: "js/runtime/bookmark-highlight",
  },
});
```

可选参数：`active` 控制新页签是否激活，默认 `true`；`world` 支持 `ISOLATED` 或 `MAIN`，默认 `ISOLATED`；`allFrames` 默认 `false`；`waitUntil` 支持 `loading` 或 `complete`，默认 `loading`；`timeoutMs` 默认 `30000`。

### Side Panel 图片下载

- “图片下载”通过内容脚本扫描当前网页中的图片和 CSS 背景图，再在侧栏预览、筛选并打包下载；浏览器内部页面等未注入内容脚本的页面会显示扫描失败原因。
- 可点击缩略图查看大图；按 Base64、反选和关键词筛选后，URL 聚类正则默认全选，取消勾选会将对应图片置灰，并从下载中排除。

### 真实标签页自动化

- Side Panel 新增“自动化”页，可连接当前真实 Chrome 标签页，读取 title/url，执行截图，录制用户操作并生成结构化步骤
- 支持结构化步骤：`goto`、`click`、`fill`、`press`、`wait`、`extract`、`screenshot`、`verifyText`
- 后台通过 `chrome.scripting.executeScript` 在当前页执行步骤，优先使用 `role`、`label`、`placeholder`、`text`、`testid` 定位，`css` 作为 fallback
- 面板可创建/加载后端任务，保存步骤，创建 run，并逐条上报 event 和 screenshot
- 默认后端地址为 `http://127.0.0.1:8787`，可在面板中修改并保存到 `chrome.storage.local`
- `real-run` 会在执行前要求用户确认；提交、删除、支付、发送等高风险点击默认需要明确确认
- 当前实现不依赖 `debugger` 权限；如果后续切换为 `@playwright-repl/playwright-crx`，再启用 `debugger` 权限和 Playwright page/context runtime

最小使用流程：

```text
打开目标网页
  -> 打开扩展 Side Panel 的“自动化”
  -> 点击“连接当前页”
  -> 手动添加 JSON 步骤，或点击“开始录制”生成步骤
  -> 保存任务和步骤
  -> 选择 dry-run 或 real-run
  -> 执行并上报到 Go 后端
```

### 个人主页

- 提供独立创意个人主页，包含动漫赛博主视觉、幻想展柜、技法展示、丰富动画交互与静态模式切换
- 开发模式可访问 `http://127.0.0.1:5173/pages/profile.html`
- 浏览器插件环境下访问插件的 options 页面；当前已将 `PanelNav`、星舰总览弹层 `TacticalOverview`、玻璃星轨光标 `GlassCursor`、浏览器变量查看器以及 7 个星舰配置视图迁移为 React 组件

### 战役选择页

- 新增 React + Tailwind CSS 战役选择 UI，入口为 `src/pages/campaign.html`
- 页面采用三栏战术面板布局：左侧战役档案列表、中间战区全息投影、右侧任务状态与难度选择
- 中间主视图使用 `@react-three/fiber`、`@react-three/drei` 和 Three.js 渲染线框全息地球，包含星点背景、地表点阵、陆地海岸线、国家边界线、区域环线、自转与鼠标拖拽旋转；点击地球任务点可在右侧面板查看任务信息
- 开发模式可访问 `http://127.0.0.1:5173/pages/campaign.html`

### 双手异色空间 Demo

- 新增全屏摄像头互动页 `src/pages/hand-portals.html`，使用 MediaPipe Tasks Vision 在浏览器端识别双手。
- 页面取左右手的拇指、食指、中指和小指指尖，相邻指尖连接出红、蓝、绿三片四边形空间；每片空间通过 Canvas 四边形蒙版裁切一套不同滤镜风格的实时摄像头画面。
- 指尖位置使用指数平滑跟随，降低手部检测抖动；开发模式可访问 `http://127.0.0.1:5173/pages/hand-portals.html`。

### 3D 旋转展示页

- `src/pages/index.html` 已封装为 Vue 3 入口，页面逻辑集中在 `src/pages/index/App.vue`
- 保留旧版 `rotation3D` 插件的底座、节点、连线、点击和拖拽旋转行为，并改为加载本地脚本资源
- Options 主页仍使用星舰指挥中心布局，中间全息投影区域保留原 2D 星舰投影，并复用 3D 旋转组件替代中心模块面板
- Options 主页左侧雷达卡片重绘为状态展示仪表，增加同心脉冲、错峰目标回波和低动效降级，不再承担点击导航
- Options 主页 Hero 统一动效节奏，增加舰桥舷窗框架、中心主视窗厚边和顶部控制梁，强化前窗式指挥舱观感
- Options 主页左上角状态区域替换为“星舰智能 AI”动态图标，包含星舰轮廓、AI 核心、轨道环和低动效降级
- Options 主页顶部标题区改为动态舰桥信号解析条，展示链路、坐标、AI 状态和波形信号

### 悬浮球光谱效应

- 悬浮球工具箱新增“光谱效应”，内置棱镜折射、极光幕布、光谱环和衍射薄膜四种视觉组件
- 支持在抽屉内切换预览、调节光谱强度、暂停动效，并复制当前效果的 CSS 片段用于开发参考

### 滚动时间轴组件

- 新增可复用 React 组件 `src/assets/components/ScrollingTimeline.tsx`
- 样式位于 `src/assets/components/ScrollingTimeline.scss`，使用项目已有的 `lucide-react` 图标
- 支持横向滚动、左右导航、节点/卡片点击、键盘方向键与 Home/End 导航
- 通过 `items` 传入时间轴数据；使用 `activeId` + `onActiveIdChange` 受控，或省略 `activeId` 使用组件内部状态

```tsx
<ScrollingTimeline
  activeId={activeId}
  items={timelineItems}
  onActiveIdChange={setActiveId}
  onSelect={handleTimelineSelect}
/>
```

### 广告拦截入口与规则配置

2026-12-04

修改

- 广告拦截入口迁移到浏览器右键菜单，Options 左上角改为规则配置页

a. 右键菜单新增「广告拦截（点选页面元素）」，由后台向内容脚本发送 `TRIGGER_COMPONENT_CAPTURE`，不再依赖 popup 页签
b. 取消 popup 的「拦截」独立入口，移除设置页中的广告拦截开关，广告拦截默认开启
c. 拦截规则统一存放于 `chrome.storage.local`（键 `kria-nove:ad-block-rules`），旧版本写入宿主页面 localStorage 的规则会在首次读取时自动迁移合并
d. 规则按站点域名匹配，避免不同站点使用相同选择器时互相误拦截
e. Options 页面左上角「广告拦截」面板按站点展示全部规则，支持编辑选择器、拦截效果、替换内容以及删除规则
f. 影响文件：`src/modules/adBlocker/{rules-storage,adBlocker,early,index,App}.ts(x)`、`src/service-worker/background/context-menu.ts`、`src/pages/options/views/AdBlockRulesView.tsx`、`src/pages/options/{App.tsx,layout/PanelNav.tsx,views/starshipModules.ts}`、`src/pages/popup/{App.tsx,composables/usePluginManager.ts}`
g. 相关单测：`test/react-adblock-rules.spec.ts`

## License

MIT
