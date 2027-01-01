<div align="center">

# tabletalk · 手谈

### 熟人好友之间的棋牌空间

让棋局回到棋局，让朋友回到朋友。

<p>
  <img src="https://img.shields.io/badge/Blood-0.0.25-7c3aed?style=for-the-badge" alt="Blood">
  <img src="https://img.shields.io/badge/SQLite-local-0f80cc?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/macOS-native-111111?style=for-the-badge&logo=apple&logoColor=white" alt="macOS">
  <img src="https://img.shields.io/badge/Windows-WebView2-0078d4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows">
  <img src="https://img.shields.io/badge/Android-test_APK-3ddc84?style=for-the-badge&logo=android&logoColor=white" alt="Android">
  <img src="https://img.shields.io/badge/Web-WASM-654ff0?style=for-the-badge&logo=webassembly&logoColor=white" alt="WebAssembly">
</p>

<p>
  <a href="doc/产品设计.md">产品设计</a> ·
  <a href="doc/技术架构.md">技术架构</a> ·
  <a href="doc/运行说明.md">运行说明</a> ·
  <a href="CHANGELOG.md">变更记录</a>
</p>

</div>

<p align="center">
  <img src="doc/中国象棋.png" alt="tabletalk 中国象棋界面预览" width="860">
</p>

## 这是什么

`tabletalk`（手谈）是一款为熟人好友设计的棋牌应用。它将五子棋、围棋、中国象棋和麻将放进一个统一而安静的游戏空间里。

你可以不登录，打开就和电脑下一局。登录后可以用手谈号添加好友，邀请三人打麻将，或者约一位好友下棋。

手谈不做充值、提现、现金兑换、平台积分、商城、广告和公开排位。房间里的筹码只是一种临时记分方式，不能离开房间，也不会成为任何现实资产。

## 设计理念

| 原则 | 体验 |
| --- | --- |
| 轻 | 不登录也能开始，不把社交系统挡在棋盘前面 |
| 真 | 棋盘、棋子、牌面和声音都尽量保留真实桌游的质感 |
| 稳 | 规则由独立核心模块负责，界面只呈现当前局面 |
| 友 | 房间服务熟人对局，不做陌生人流量和复杂排名 |
| 久 | 采用可跨平台的 Blood 核心，为桌面、移动端和网页保留空间 |

## 当前进度

当前开发版本见 [tabletalk-app/package.blood](tabletalk-app/package.blood)，可下载版本见 [GitHub Releases](https://github.com/ligson/tabletalk/releases)。macOS 支持原生离线运行。

| 游戏 | 已实现内容 |
| --- | --- |
| 五子棋 | 15×15 棋盘、A–O 与 1–15 坐标、简单/中级/困难人机、基础威胁判断、胜负统计 |
| 围棋 | 19×19、三档人机与同屏双人、提子、禁自杀、简单劫、连续停两手数子 |
| 中国象棋 | 标准 32 子、三档人机与同屏双人、合法走法、吃子、蹩马腿、塞象眼、炮架、将军、应将、将死和困毙 |
| 麻将 | 四人十三张、不允许吃、支持碰、明杠、暗杠、补杠、胡牌和流局，便携版提供俯视牌墙、公共弃牌区、分家碰杠和普通话报牌 |

围棋按盘面数子，白贴 7.5 目，停手前请先提净死子。Blood 服务端负责房间权限、发牌、行动裁定和结算。联机版通过 HTTP 轮询同步，默认使用 SQLite 保存账号、好友和战绩。一个 Blood 进程可以同时提供网页、WASM 和 API，运行时需要所选数据库的命令行客户端，启用 LiveKit 时还需要 curl。

## 运行方式

[Docker 单镜像部署](doc/Docker部署.md) 将 Blood 服务端、网页、WASM 和可选管理后台一起打包。宿主机保留编排、环境变量、配置、数据、日志和备份。

安装 Blood，并确保 `blood` 命令已经加入当前用户的 `PATH`。安装目录由每台电脑自行决定，项目文档不会记录个人电脑路径。

```sh
# 检查
cd tabletalk-app
blood check --all-errors

# 测试
blood test --show-output

# 构建 macOS 桌面程序
blood build tabletalk.main -o tabletalk
./tabletalk
```

资源处理脚本需要 Python、Pillow、NumPy 和 ffmpeg。日常运行直接使用仓库里的资源，不需要联网下载素材。

## 自动发布

在 GitHub 仓库的 **Actions → Release tabletalk → Run workflow** 中触发发布。版本输入留空时，流程会读取 `tabletalk-app/package.blood`、`CHANGELOG.md` 和已有标签中的最高版本，并自动递增修订号。也可以填写一个明确的语义化版本。

手动发布会提交版本和变更记录，并创建同名标签。直接推送数字版本标签也能触发构建，默认生成预发布版。发布说明优先使用 CHANGELOG 中的更新内容。

网页部署请解压 `web.zip`，将 `index.html` 与 `tabletalk.wasm` 放在同一目录。单文件离线版内嵌相同的 Blood 模块。认证流程、游戏目录和难度选项由 Blood 管理。本地开发统一运行 `bash tools/dev.sh start`，macOS 会打开与网页共用界面的桌面版，详见[运行说明](doc/运行说明.md)。

发布需要客户端 Linux x64、macOS ARM64、Windows x64、Android 测试 APK、离线网页、独立 WebAssembly 文件、管理后台 HTML，以及服务端 Linux x86_64 和 Linux arm64 两个独立压缩包。所有目标在构建成功后才创建正式 Release。macOS 包是可双击的 `.app`，会打开内嵌的离线页面。直接在 macOS 本机运行构建脚本时使用系统 WebKit，CI 包在 Ubuntu 上生成浏览器启动器。已有历史版本的附件保持不变。

## 技术栈

<p>
  <img src="https://img.shields.io/badge/Blood-language-7c3aed?style=flat-square" alt="Blood language">
  <img src="https://img.shields.io/badge/Blood_UI-client-8b5cf6?style=flat-square" alt="Blood UI">
  <img src="https://img.shields.io/badge/AppKit-media_bridge-111111?style=flat-square&logo=apple&logoColor=white" alt="AppKit">
  <img src="https://img.shields.io/badge/SQLite-offline-0f80cc?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/PostgreSQL-compatible-4169e1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/MySQL-compatible-4479a1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL">
  <img src="https://img.shields.io/badge/WebSocket-planned-333333?style=flat-square" alt="WebSocket">
  <img src="https://img.shields.io/badge/Python-assets-f7c843?style=flat-square&logo=python&logoColor=111111" alt="Python">
</p>

| 层次 | 选择 | 作用 |
| --- | --- | --- |
| 游戏核心 | Blood | 规则、状态、动作验证、AI 入口和测试 |
| 原生客户端 | Blood `ui` | macOS 和 Linux 桌面界面 |
| 便携客户端 | Blood → WebAssembly、HTML、CSS、JavaScript | 离线对局、音效、触控棋盘和后台 AI |
| 系统宿主 | Go + WebView2、Java + Android WebView | Windows x64 EXE 和 Android 测试 APK |
| 桌面媒体 | Objective-C / AppKit FFI | macOS 图片加载和 WAV 音效播放 |
| 联机数据 | Blood SQL 适配器、SQLite、PostgreSQL、MySQL | 账号、好友申请和对局结算 |
| 房间语音 | LiveKit Server 1.14.1、LiveKit JS 2.26.3、WebRTC | Blood 签发限房间的短期令牌，语音由 SFU 转发 |
| 服务端数据库 | PostgreSQL / MySQL | 联机账户、房间、事件和统计的兼容目标 |
| 联机传输 | HTTPS / WebSocket | 账号、房间接口和实时对局事件的规划方案 |
| 资源工具 | Python / Pillow / NumPy / ffmpeg | 棋盘、棋子、牌面和音效的离线处理 |

Windows 需要 Edge WebView2，Android 需要 8.0 及以上系统和近期版本的系统 WebView。网页可下载后用现代浏览器直接打开。三端使用同一份离线页面，详见[构建与验证](doc/运行说明.md)。Linux 暂缺原生图片和声音。

## 产品模式

### 离线模式

不需要账号，不依赖网络。玩家选择游戏和难度后立即开始，便携版五子棋和麻将只统计本次运行的胜负，关闭后清空。

### 好友房间

[好友与组局设计](doc/好友与组局.md)支持四人麻将、双人五子棋、围棋和中国象棋。登录后点击顶部头像查看账号或退出登录。右上角可查看好友、邀请与战绩。点击「好友」复制手谈号，另一方查找并发送申请。双方确认后，房主点击「创建房间」选择玩法、筹码和局数。好友接受邀请后还要单独点「准备」。麻将首局四人各掷两颗骰子，按点数定东南西北，之后逐局轮庄。全员在线并准备就绪后，房主手动开局，也可确认重开本局。每局结束后原班人马重新准备。对局中房主点击「⋯ → 解散房间」并确认，会删除本桌全部数据，包括所有人的本桌战绩。

点击「加入语音」即可和同桌已加入的好友同时通话。麦克风默认关闭，游戏音效和通话独立控制。麻将支持五分底、一炮多响和杠分累加，牌桌上可随时查看[计分规则](doc/麻将.md)。

本地可以用四个标签页分别登录不同账号。跨设备对局需要共同的 HTTPS 服务地址，多人语音优先使用 LiveKit，可自托管或接入 LiveKit Cloud，详见[运行说明](doc/运行说明.md)。

### 统计与隐私

个人统计只展示玩过局数、胜局数、负局数、和棋数和麻将净分。未登录数据只在本地保存，云端统计需要登录后才会产生。

## 架构概览

```text
Windows / macOS / Android / Web
                 │
           Blood 客户端
                 │
        HTTPS + WebSocket
                 │
           Blood 服务端
        ┌────────┼────────┐
        │        │        │
      账号服务  房间服务  游戏服务
                 │
       SQLite / PostgreSQL / MySQL
```

游戏规则不依赖 UI 和数据库。离线模式与联机模式复用同一套规则验证，联机对局由服务端重新验证动作并维护权威状态。

## 代码结构

```text
tabletalk/
├── tabletalk-app/           # 完整 Blood 客户端包
│   ├── core/                # 公共状态与游戏规则
│   ├── ui/                  # 菜单、棋盘和牌桌界面
│   ├── assets/              # 棋盘、棋子、牌面和音效
│   ├── native/              # 平台媒体桥接代码
│   ├── desktop.blood        # 桌面窗口和媒体资源上传
│   ├── main.blood           # 应用入口与消息分发
│   └── package.blood        # Blood 包和 FFI 配置
├── tools/                   # 资源生成与处理脚本
├── doc/                     # 设计、规则、架构和运行文档
├── tabletalk-admin/         # Vue 3 + TypeScript + Vite + Ant Design Vue 管理后台
├── tabletalk-server/        # 独立 Blood 服务端包
│   ├── main.blood           # HTTP、认证和房间 MVP
│   ├── auth/                # 认证边界
│   ├── room/                # 房间边界
│   ├── game/                # 权威对局边界
│   ├── protocol/            # 联机协议边界
│   ├── repository/          # 数据访问边界
│   └── database/            # 数据库迁移边界
└── CHANGELOG.md             # 版本与变更记录
```

## 文档

- [产品设计](doc/产品设计.md)  产品定位、用户模式、房间和筹码边界
- [技术架构](doc/技术架构.md)  Blood、客户端、服务端和数据层设计
- [数据库设计](doc/数据库设计.md)  SQLite、PostgreSQL、MySQL 兼容方案
- [管理后台](doc/管理后台.md)  独立管理员登录、在线修改密码、用户和房间管理，默认关闭。参阅[前端目录与维护规则](doc/管理后台.md#前端目录与维护规则)
- [服务端设计](doc/服务端设计.md)  Blood 服务端分层、权限和实现范围
- [联机协议](doc/联机协议.md)  登录、房间和事件接口约定
- [服务端数据库](doc/服务端数据库.md)  Repository、迁移和事务边界
- [版本规划](doc/版本规划.md)  版本目标和迭代顺序
- [运行说明](doc/运行说明.md)  构建、运行和当前限制
- [麻将玩法](doc/麻将.md)  十三张麻将规则和流程
- [中国象棋](doc/中国象棋.md)  棋盘素材、走法和音效说明
- [变更记录](CHANGELOG.md)  每次版本的 UTC 时间与改动摘要

## 发展路线

1. 完善五子棋 AI、悔棋、认输和本地对局保存。
2. 完善围棋死子确认、循环局面裁决和基础棋谱。
3. 加强中国象棋残局搜索并增加棋局记录。
4. 优化好友房间增量同步、推送和服务重启恢复。
5. 建立 SQLite、PostgreSQL、MySQL 的统一 Repository 测试。
6. 完成 Windows、macOS、Android 和 Web 的最小可用版本。

## 资源与许可

中国象棋棋盘和棋子素材基于 Wikimedia Commons 上 Francesc Fort 拍摄的 [Escacs Xinesos](https://commons.wikimedia.org/wiki/File:Escacs_Xinesos.jpg)，原始作品采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可。项目对图片做了透视校正、裁切、调色和棋盘线重绘，详见[中国象棋文档](doc/中国象棋.md)。落子音效为项目本地合成资源。

## 版本维护

项目采用语义化版本号。每次功能、界面、规则、架构、资源或文档发生变化时，都要检查本 README 的产品介绍、当前状态、技术栈和目录结构，并在 `CHANGELOG.md` 记录版本号、UTC 时间、改动内容和已知限制。

README 是项目对外的入口文档，只保留根目录这一份。`doc/` 目录只存放专题设计和技术文档，避免出现多个项目首页造成信息分叉。

