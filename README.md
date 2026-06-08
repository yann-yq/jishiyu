# 及时雨志愿者服务队 · 微信小程序

西南大学计算机与信息科学学院 软件学院团委下属志愿者服务队 —— 为全校师生提供免费电脑维修与技术支持服务。

## 功能介绍

### 三种角色 · 一体化协作

| 角色 | 功能 |
|------|------|
| **学生** | 提交维修工单、查看订单进度、FAQ 常见问题自助排查 |
| **队员（志愿者）** | 接单大厅抢单、处理维修任务、记录维修结果 |
| **顾问** | 队员管理、数据统计看板、全局工单管理 |

### 核心页面

- **启动页** → 身份验证入口
- **登录页** → 学生 / 队员 / 顾问三种角色登录
- **学生端**：提交报修 → 我的工单 → 常见问题
- **队员端**：接单大厅 → 我的任务
- **顾问端**：工单管理 → 队员管理 → 数据统计
- **共享模块**：订单详情、服务评价
- **个人中心**：个人资料、反馈提交

## 技术栈

- **框架**：原生微信小程序（非 Taro / uni-app）
- **渲染引擎**：Skyline
- **后端**：腾讯云 CloudBase（环境 ID：`cloud1-d9gb7hbeu91359bd9`）
- **云函数**：Node.js
- **数据库**：CloudBase 云数据库
- **国际化**：i18n 多语言支持

## CloudBase 部署信息

| 资源 | 名称 | 状态 |
|------|------|------|
| 环境 ID | `cloud1-d9gb7hbeu91359bd9` | 运行中 |
| 区域 | `ap-shanghai` | - |
| 云函数 | `sendSubscribeMessage` | 已部署（暂不启用） |
| 数据库 | NoSQL 文档数据库 | 运行中 |
| 云存储 | CDN 存储桶 | 运行中 |
| 静态托管 | `cloud1-d9gb7hbeu91359bd9-1438511096.tcloudbaseapp.com` | 在线 |

> **注意**：订阅消息功能当前已禁用（个人开发者限制）。如需启用，请先申请订阅消息模板，然后取消代码注释。

## 本地开发

### 环境要求

- 微信开发者工具（最新稳定版）
- Node.js >= 16
- 已开通 CloudBase 云开发

### 启动步骤

```bash
# 1. 用微信开发者工具打开项目根目录

# 2. 在开发者工具中开通云开发，确保环境 ID 匹配（cloud1-d9gb7hbeu91359bd9）

# 3. （可选）如需启用订阅消息，先申请模板，然后取消代码注释并部署云函数
```

## 项目结构

```
├── pages/                  # 页面
│   ├── splash/             # 启动页
│   ├── login/              # 登录页
│   ├── student-home/       # 学生首页
│   ├── member-home/        # 队员首页
│   ├── advisor-home/       # 顾问首页
│   ├── profile/            # 个人中心
│   ├── feedback/           # 反馈页
│   ├── student/            # 学生分包（报修/工单/FAQ）
│   ├── member/             # 队员分包（大厅/任务）
│   ├── advisor/            # 顾问分包（管理/队员/统计）
│   └── shared/             # 共享分包（订单详情/评价）
├── components/             # 公共组件
│   ├── empty-state/        # 空状态占位
│   ├── icon/               # 通用图标组件
│   ├── order-card/         # 工单卡片
│   ├── page-header/        # 页面头部
│   ├── stats-card/         # 数据统计卡片
│   └── status-badge/       # 状态标签
├── cloudfunctions/                  # 云函数
│   └── sendSubscribeMessage/        # 订阅消息发送
├── custom-tab-bar/         # 自定义 TabBar
├── i18n/                   # 国际化语言包
├── behaviors/              # 共享行为（复用逻辑）
├── utils/                  # 工具函数
│   ├── crypto.js           # 加密工具
│   ├── notify-config.js    # 通知配置
│   └── store.js            # 全局状态管理
└── images/                 # 图片资源
```

## 配置文件

| 文件 | 说明 |
|------|------|
| `app.json` | 小程序全局配置 |
| `app.miniapp.json` | 小程序适配器配置 |
| `project.config.json` | 项目编译配置 |
| `project.miniapp.json` | 小程序项目补充配置 |

## 贡献指南

1. Fork 本仓库
2. 新建特性分支：`git checkout -b feat/xxx`
3. 提交代码：`git commit -m "feat: 新增xxx功能"`
4. 推送到远程：`git push origin feat/xxx`
5. 提交 Pull Request

## 许可

本项目遵循仓库中 LICENSE 文件的许可条款。
