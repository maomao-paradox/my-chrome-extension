<p align="center">
  <img src="./nautilus.svg" width="112" height="112" alt="Nautilus 鹦鹉螺标志" />
</p>

<h1 align="center">Nautilus</h1>

<p align="center">在浏览器侧边栏使用网页工具与 AI 助手，不必离开当前页面。</p>

<p align="center">
  <a href="#快速开始">快速开始</a> ·
  <a href="#使用指南">使用指南</a> ·
  <a href="#开发与贡献">开发与贡献</a> ·
  <a href="#鸣谢">鸣谢</a>
</p>

## 项目介绍

Nautilus 是一个基于 Manifest V3 的 Chrome 扩展，把批量图片下载、页面元素拦截、站点功能配置与 AI 对话放在同一个浏览器工作台里。日常网页工具不依赖 AI 或后端；需要对话时，可配置模型服务，并按需部署独立的记忆后端。

| 功能 | 用途 |
| --- | --- |
| 图片下载 | 扫描当前网页的图片，按 URL 分组筛选，支持预览及批量打包下载。 |
| 元素拦截 | 在网页上点选要隐藏的元素；保存的规则仅应用于对应站点。 |
| AI 对话 | 在侧边栏进行流式对话，支持角色记忆；可配置自定义模型，也可使用后端代理。 |
| 网页工具（WebMCP） | 查看支持 WebMCP 的页面所注册的工具，手动传参执行；兼容的 AI 模型链路也可调用这些工具。 |
| 站点功能配置 | 在受支持的站点上单独启用或停用对应的内容脚本功能。 |

## 快速开始

**环境要求：** Chrome 127 或更新版本、Git、Node.js（建议使用与项目 `.nvmrc` 一致的 22.13.0）及 npm。

```bash
git clone https://github.com/maomao-paradox/Nautilus.git
cd Nautilus/extension
npm install
npm run build
```

1. 在 Chrome 地址栏打开 `chrome://extensions`，开启右上角的 **开发者模式**。
2. 点击 **加载已解压的扩展程序**，选择刚生成的 `Nautilus/extension/dist` 目录。
3. 打开普通网页，右键选择 **开启侧边栏**。重新构建后，在扩展管理页点击 **重新加载**，再刷新要使用扩展的网页。

## 使用指南

- **批量下载网页图片：** 在侧边栏打开 **图片下载**，预览图片，勾选需要的 URL 分组，再下载选中图片。
- **隐藏网页元素：** 在网页右键菜单中选择 **广告拦截（点选页面元素）**，点击目标元素并确认拦截范围。
- **配置站点功能：** 在受支持的站点按 `Ctrl+Shift+K`（macOS 为 `Command+Shift+K`）打开配置面板，按需启用功能。
- **开始 AI 对话：** 打开扩展的设置页，在 **AI 终端** 选择 **自定义**，按模型提供方要求填写模型 ID、API 地址和密钥，再回到侧边栏发起对话。也可以使用 **后端代理**，前提是已部署后端并配置上游模型。
- **使用 WebMCP：** 打开侧边栏的 **网页工具**。只有页面注册了 WebMCP 工具时才会显示可调用的工具。仅在信任网页及其工具时执行调用或授权 AI 调用。

### 可选：运行记忆后端

不部署后端时，角色记忆默认保存在浏览器本地。若要将记忆保存到独立 SQLite 数据库，或通过后端代理访问模型，请安装 Rust 工具链，然后在仓库根目录执行：

```bash
cd memory-server
cargo run
```

默认服务地址为 `http://127.0.0.1:8790`。如果要使用 AI 后端代理，还需设置可访问的 `MODEL_API_URL` 和对应的 `MODEL_ID`。Docker 启动方式、API 令牌和完整配置见 [记忆后端文档](./memory-server/README.md)。

> 使用 AI 时，请留意模型服务的数据处理政策。对话内容及相关上下文可能发送给所配置的模型服务；请勿提交不应传出的敏感信息。

## 开发与贡献

| 目录 | 说明 |
| --- | --- |
| [extension](./extension/) | Chrome 扩展，使用 React、TypeScript 和 Vite。构建选项见 [扩展文档](./extension/README.md#快速开始)。 |
| [memory-server](./memory-server/) | 可选的 Rust 记忆服务，使用 axum 和 SQLite，附 [OpenAPI 规范](./memory-server/openapi.yaml)。 |
| [docs](./docs/) | 功能设计与实现笔记。 |

在 `extension` 目录执行 `npm test` 运行扩展测试；在 `memory-server` 目录执行 `cargo test` 运行后端测试。欢迎提交 [Issue](https://github.com/maomao-paradox/Nautilus/issues) 或 [Pull Request](https://github.com/maomao-paradox/Nautilus/pulls)。反馈问题时，请注明 Chrome 版本、复现步骤和预期结果，并移除日志里的密钥和个人信息。

## 鸣谢

- [React](https://react.dev/)、[Ant Design](https://ant.design/) 和 [TypeScript](https://www.typescriptlang.org/) 为扩展提供界面组件与类型基础。
- [Vite](https://vite.dev/) 和 [CRXJS](https://crxjs.dev/) 支持扩展构建，[Vitest](https://vitest.dev/) 支持测试。
- [axum](https://github.com/tokio-rs/axum)、[SQLx](https://github.com/launchbadge/sqlx) 和 [SQLite](https://sqlite.org/) 支撑记忆后端。
- 感谢所有提交代码、报告问题和提供使用反馈的贡献者。

<details>
<summary>历史更新</summary>

- **2026-12-08**：侧边栏图片下载将 Data URL 单独分组，避免把 Base64 载荷编译成正则导致报错；保留原始图片供下载。

</details>
