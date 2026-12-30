# tabletalk-app

手谈客户端 Blood 包，包含游戏核心、界面、平台宿主、资源和构建入口。

```text
core/       五子棋、围棋、中国象棋、麻将规则与 AI
ui/         菜单、棋盘、牌桌和交互界面
platform/   Web、Windows、Android、macOS 宿主
native/     桌面媒体桥接
assets/     棋盘、棋子、麻将牌、图标和声音
```

客户端支持未登录离线人机模式。登录和好友联机由同级目录的 `../tabletalk-server` 提供服务。

```sh
blood check
blood test
blood build tabletalk.main -o tabletalk
```
