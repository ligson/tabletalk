# tabletalk-server

`tabletalk-server` 是手谈的 Blood 服务端 MVP。它与根目录的 Blood 客户端分开构建，负责登录、好友房间和联机对局的服务端入口。

## 当前能力

- `GET /healthz` 健康检查
- `POST /api/v1/auth/register` 注册账号
- `POST /api/v1/auth/login` 登录并返回会话令牌
- `GET /api/v1/auth/captcha` 获取注册和登录验证码
- `GET /api/v1/me` 查询当前账号
- `POST /api/v1/rooms` 创建好友房间
- `GET /api/v1/rooms` 查询当前账号可见的房间
- CORS 和 `Authorization: Bearer ...` 基础处理
- 统一 `success/message/httpCode/data` JSON Envelope
- 用户名只允许英文字母和数字，认证支持用户名或邮箱
- 注册和登录都必须提交验证码
- Blood 原生 TCP HTTP 服务循环

当前版本使用 `repository/memory.blood` 内存 Repository，适合本地开发和接口联调。账号密码与房间在进程退出后清空，生产环境接入数据库前不能用于正式部署。

## 启动

在本目录运行以下命令。`blood` 由每台电脑自行安装并加入 PATH，项目不记录个人安装路径。

```sh
blood check
blood test
blood build -o tabletalk-server
./tabletalk-server
```

默认监听 `127.0.0.1:8080`。客户端的离线模式不会访问这个服务，登录、好友房间和云端统计才需要服务端。

所有业务 HTTP 接口遵循 [联机协议](../doc/联机协议.md)，响应中的 `httpCode` 始终与真实 HTTP 状态码一致。

## 目录

```text
tabletalk-server/
├── main.blood          # 服务启动和路由编排
├── auth/service.blood  # 用户序列化和认证服务
├── room/service.blood  # 房间序列化和邀请码
├── game/authority.blood# 联机动作基础验证
├── protocol/http.blood # HTTP 请求解析和响应
├── repository/memory.blood # 本地内存 Repository
└── database/migration.blood # 兼容数据库基础迁移
```

下一步会把内存实现替换为 Repository 接口，并增加事件序号、断线重连、权威规则验证和 WebSocket 推送。
