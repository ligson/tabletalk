<div align="center">

# tabletalk · 手谈

### 熟人好友之间的棋牌空间

让棋局回到棋局，让朋友回到朋友。

<p>
  <img src="https://img.shields.io/badge/Blood-0.0.25-7c3aed?style=for-the-badge" alt="Blood">
  <img src="https://img.shields.io/badge/SQLite-local-0f80cc?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/macOS-native-111111?style=for-the-badge&logo=apple&logoColor=white" alt="macOS">
  <img src="https://img.shields.io/badge/Windows-target-0078d4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows">
  <img src="https://img.shields.io/badge/Android-target-3ddc84?style=for-the-badge&logo=android&logoColor=white" alt="Android">
  <img src="https://img.shields.io/badge/Web-target-654ff0?style=for-the-badge&logo=webassembly&logoColor=white" alt="WebAssembly">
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

你可以不登录，打开就和电脑下一局。也可以登录后创建朋友房间，用邀请码邀请熟人，按房间规则完成一局又一局的娱乐记分。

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

当前功能版本是 **0.5.12**。仓库目前提供可运行的 macOS 原生离线版本，文档修订版本是 **0.5.12**。

| 游戏 | 已实现内容 |
| --- | --- |
| 五子棋 | 15×15 棋盘、A–O 与 1–15 坐标、简单/中级/困难人机、基础威胁判断、胜负统计 |
| 围棋 | 19×19 棋盘、黑白轮流落子 |
| 中国象棋 | 标准 32 子、同屏双人、合法走法、吃子、蹩马腿、塞象眼、炮架、将军、应将、将死和困毙 |
| 麻将 | 四人十三张、不允许吃、支持碰、明杠、暗杠、补杠、胡牌和流局，含牌面和报牌音效 |

当前 Blood 测试共 18 项，全部通过。电脑象棋、围棋提子和终局、账号系统、好友联机以及服务端结算属于后续迭代。

## 运行方式

安装 Blood，并确保 `blood` 命令已经加入当前用户的 `PATH`。安装目录由每台电脑自行决定，项目文档不会记录个人电脑路径。

```sh
# 检查
blood check --all-errors

# 测试
blood test --show-output

# 构建 macOS 桌面程序
blood build tabletalk.main -o tabletalk
./tabletalk
```

资源处理脚本需要 Python、Pillow、NumPy 和 ffmpeg。日常运行直接使用仓库里的资源，不需要联网下载素材。

## 自动发布

在 GitHub 仓库的 **Actions → Release tabletalk → Run workflow** 中触发发布。版本输入留空时，流程会读取 `package.blood`、`CHANGELOG.md` 和已有标签中的最高版本，并自动递增修订号。也可以填写一个明确的语义化版本。

发布流程会依次完成版本文件更新、Changelog 记录、提交、同名 Git 标签、Blood 多目标构建和 GitHub Release。每个 Release 会附带 macOS、Linux、Windows 原生包以及 WebAssembly、Android 构建目标包，Release Notes 取自该版本的 `CHANGELOG.md` 内容。WebAssembly 和 Android 目前是编译产物，还需要后续补充网页壳和 Android 应用封装才能进入最终分发渠道。

如果构建矩阵中的任何目标失败，Release 不会创建。版本提交和标签可能已经推送，此时修复构建问题后应删除失败标签，再重新运行发布流程。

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
| 客户端界面 | Blood `ui` | 菜单、棋盘、牌桌和交互状态 |
| 桌面媒体 | Objective-C / AppKit FFI | macOS 图片加载和 WAV 音效播放 |
| 本地数据 | SQLite | 离线统计、设置和未完成对局 |
| 服务端数据库 | PostgreSQL / MySQL | 联机账户、房间、事件和统计的兼容目标 |
| 联机传输 | HTTPS / WebSocket | 账号、房间接口和实时对局事件的规划方案 |
| 资源工具 | Python / Pillow / NumPy / ffmpeg | 棋盘、棋子、牌面和音效的离线处理 |

Blood 目前仍处于早期阶段。Windows、Android 和 Web 的正式发布需要分别完成宿主、打包和跨平台构建检查。上方平台徽章表示项目目标，不代表当前已有正式安装包。

## 产品模式

### 离线模式

不需要账号，不依赖网络。玩家选择游戏和难度后立即开始，当前设备保存胜负统计和必要的本地状态。

### 好友房间

登录后创建或加入房间。房主选择游戏、参与人数、规则和每位玩家的初始筹码，玩家通过邀请码加入。每局结束后记录本局变动和剩余筹码，房间结束后筹码不会进入个人账户。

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
├── core/                    # 公共状态与游戏规则
│   ├── model.blood          # 屏幕、消息、应用状态
│   ├── gomoku_ai.blood      # 五子棋人机入口
│   └── game/
│       ├── mahjong/         # 麻将牌型、碰杠胡和牌局
│       └── xiangqi/         # 中国象棋阵形与合法走法
├── ui/                      # 菜单、棋盘和牌桌界面
├── assets/                  # 棋盘、棋子、牌面和音效
├── native/                  # 平台媒体桥接代码
├── tools/                   # 资源生成与处理脚本
├── desktop.blood            # 桌面窗口和媒体资源上传
├── main.blood               # 应用入口与消息分发
├── package.blood            # Blood 包和 FFI 配置
├── doc/                     # 设计、规则、架构和运行文档
└── CHANGELOG.md             # 版本与变更记录
```

## 文档

- [产品设计](doc/产品设计.md)  产品定位、用户模式、房间和筹码边界
- [技术架构](doc/技术架构.md)  Blood、客户端、服务端和数据层设计
- [数据库设计](doc/数据库设计.md)  SQLite、PostgreSQL、MySQL 兼容方案
- [版本规划](doc/版本规划.md)  版本目标和迭代顺序
- [运行说明](doc/运行说明.md)  构建、运行和当前限制
- [麻将玩法](doc/麻将.md)  十三张麻将规则和流程
- [中国象棋](doc/中国象棋.md)  棋盘素材、走法和音效说明
- [变更记录](CHANGELOG.md)  每次版本的 UTC 时间与改动摘要

## 发展路线

1. 完善五子棋 AI、悔棋、认输和本地对局保存。
2. 完成围棋提子、禁着、终局和基础棋谱。
3. 增加中国象棋电脑对手与棋局记录。
4. 接入登录、好友房间、邀请码、断线重连和服务端权威裁判。
5. 建立 SQLite、PostgreSQL、MySQL 的统一 Repository 测试。
6. 完成 Windows、macOS、Android 和 Web 的最小可用版本。

## 资源与许可

中国象棋棋盘和棋子素材基于 Wikimedia Commons 上 Francesc Fort 拍摄的 [Escacs Xinesos](https://commons.wikimedia.org/wiki/File:Escacs_Xinesos.jpg)，原始作品采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可。项目对图片做了透视校正、裁切、调色和棋盘线重绘，详见[中国象棋文档](doc/中国象棋.md)。落子音效为项目本地合成资源。

## 版本维护

项目采用语义化版本号。每次功能、界面、规则、架构、资源或文档发生变化时，都要检查本 README 的产品介绍、当前状态、技术栈和目录结构，并在 `CHANGELOG.md` 记录版本号、UTC 时间、改动内容和已知限制。

README 是项目对外的入口文档，只保留根目录这一份。`doc/` 目录只存放专题设计和技术文档，避免出现多个项目首页造成信息分叉。

