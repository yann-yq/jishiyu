# 微信小程序项目 - AI 协作规范

## 平台心智模型

微信小程序以平台 Bug 多、隐性约束多、文档滞后而闻名。调试时始终把"平台本身存在问题"作为重要假设，而不是最后才考虑的可能性。

### 默认调试优先级
1. 先问：这是否符合已知的微信平台 Bug 或限制？
2. 搜索社区：微信开放社区、v2ex、掘金 —— 很多 Bug 报告多年未解决
3. 如果行为只在特定环境出现（iOS vs Android / 开发者工具 vs 真机），高度怀疑是平台 Bug
4. 最后才怀疑业务代码逻辑

### 已知不可靠类别
- iOS 与 Android 渲染/JS 引擎差异（V8 vs JavaScriptCore）
- 开发者工具（Chromium）vs 真机行为不一致
- API 在不同基础库版本下返回结构不同
- 分包加载的竞态条件
- Canvas/WebGL 的跨设备兼容性
- 存储 API 的配额与错误码不一致
- `wx:if` 与 `hidden` 在不同设备上的行为差异

### 工程文化
确认或怀疑是平台 Bug 后，目标应是找到 workaround，而非等待官方修复。所有变通方案需在代码中添加 `// FIXME(WECHAT-BUG):` 注释。

## 技术栈约定
- 原生微信小程序（非 Taro/uni-app）
- 优先使用 Skyline 渲染引擎
- 组件优先设计，页面 = 组件编排层
- 所有异步操作使用 async/await

## Skills 索引
- [[wechat-miniapp-architecture]] — 双线程架构 & Skyline 渲染引擎
- [[wechat-miniapp-rendering]] — 渲染管线、长列表、动画、Worklet
- [[wechat-miniapp-performance]] — 启动优化、分包、内存、网络
- [[wechat-platform-pitfalls]] — 已知平台 Bug、iOS/Android 差异、workaround 库
