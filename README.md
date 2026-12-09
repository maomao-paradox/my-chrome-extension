extension: 浏览器插件

memory-server: 记忆系统后端（Rust，axum + SQLite）

backend: 旧 Go 后端（⚠️ 已废弃，与记忆系统无关，由 memory-server 取代，保留待清理）

docs: 设计文档

2026-12-08

修复

- 侧边栏图片下载将 Data URL 单独分组，避免把 Base64 载荷编译成正则导致报错；保留原始图片供下载。
