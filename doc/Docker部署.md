# Docker 单镜像部署

一个 Linux 应用镜像包含 Blood 服务端、网页首页、WASM、管理后台及 SQLite 和 LiveKit 所需的命令行工具。镜像不含数据库、账号、私钥或运行配置。共享反向代理和 LiveKit 在应用之外独立管理。

## 构建

在项目根目录准备同版本的 Linux Blood 可执行文件、网页构建产物和管理后台。示例在 Linux x86_64 上使用 Blood 0.0.25 和 Node.js 22.12+，ARM64 需在对应架构上构建并使用匹配的 Linux 二进制。

```bash
mkdir -p dist
(cd tabletalk-server && blood build tabletalk_server.main -o ../dist/tabletalk-server)
python3 tools/web.py
(cd tabletalk-admin && npm ci && npm run build)
bash tools/build-image.sh dist/tabletalk-server tabletalk:0.5.29
```

脚本仅将指定产物及 deploy/docker 下的构建文件复制到临时目录。Dockerfile 默认基于 Debian bookworm-slim，可通过 BASE_IMAGE 构建参数指定已有的可信兼容基础镜像。单独构建出的应用镜像可用 docker save 和 docker load 跨主机传递。示例标签为本地版本，未自动推送镜像仓库。

## 运行目录

| 项目 | 用途 |
| --- | --- |
| compose.yaml | 编排一个服务，只读根文件系统，默认仅宿主机回环访问 |
| .env | IMAGE、RUN_AS、LIVEKIT_URL、ENABLE_ADMIN |
| config/ | 只读挂载提供 media.json，单独将 admin/ 挂载到 /admin-state 供原子改密 |
| data/ | SQLite 文件 .tabletalk.sqlite3，单实例写入 |
| logs/ | server.log 记录启动、标准输出和错误，按需在宿主机轮转 |
| backups/ | 宿主机管理，容器不挂载，不自动定时备份 |

从仓库根目录初始化一个新的独立运行目录，避免覆盖已有配置。以下命令适合使用非 root 用户的 Linux 主机，RUN_AS 应与数据和日志目录的所有者一致。

```bash
umask 077
run_dir="$HOME/tabletalk-run"
mkdir "$run_dir"
cp deploy/docker/compose.yaml "$run_dir/"
cp deploy/docker/.env.example "$run_dir/.env"
cd "$run_dir"
mkdir config config/admin data logs backups
sed -i "s/^RUN_AS=.*/RUN_AS=$(id -u):$(id -g)/" .env
docker compose config -q
docker compose up -d --pull never
curl -fsS http://127.0.0.1:8080/api/v1/healthz
```

如反向代理也运行在 Docker 内，移除 ports，将 server 接入代理的现有外部网络，转发到 tabletalk-server:8080。入口应提供 HTTPS 和限流。

- 默认不启用 LiveKit。使用时填写 LIVEKIT_URL，并在 config/media.json 中配置 key 和 secret。
- 后台页面在镜像内的 /app/web/admin.html，默认不对外开放。先限制 /admin/、/admin 和 /api/v1/admin/ 到可信网络，依照[管理员初始化](管理后台.md)生成 config/admin/admin.json，再设置 ENABLE_ADMIN=1。不要使用默认密码。
- 私有文件应由 RUN_AS 指定的用户持有，权限 0600。修改配置后重建容器。启用功能而缺少对应凭据时启动失败，请检查 docker compose logs 和 logs/server.log。

## 升级和恢复

确认没有进行中的对局，服务停止后内存会话和房间将清空。先准备新镜像，记录旧标签，再停止服务，将 data、config、.env 和 compose.yaml 备份到受限的 backups 子目录。切换 IMAGE 后执行 docker compose up -d --pull never，核对健康状态、网页、WASM 和登录。恢复旧镜像前检查数据库兼容性。仅在需要时停服恢复数据库，并先另存现有数据，防止覆盖升级后产生的新记录。

从旧版升级时，先创建权限为 0700 的 config/admin 目录，将原 config/admin.json 移至 config/admin/admin.json，应用新版 Compose 后重建服务。确保运行用户可写此子目录。改密后回退旧版需将最新凭据移回原位置，避免旧密码重新生效。在线改密无需重启。
