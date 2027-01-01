#!/usr/bin/env bash
set -euo pipefail

# Local development launcher for tabletalk.
# Daily: bash tools/dev.sh start
# Rebuild backend: restart. Experimental UI only: preview-native.

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STATE="$ROOT/.dev"
mkdir -p "$STATE"
NATIVE="$STATE/tabletalk-native"
if [[ "$(uname -s)" == Darwin ]]; then
  NATIVE="$STATE/TabletalkPreview.app/Contents/MacOS/tabletalk"
fi
SERVER_LOG="$STATE/server.log"
WEB_LOG="$STATE/web.log"
APP_LOG="$STATE/app.log"
SERVER_PID="$STATE/server.pid"
WEB_PID="$STATE/web.pid"
APP_PID="$STATE/app.pid"

find_blood() {
  if command -v blood >/dev/null 2>&1; then
    command -v blood
    return
  fi
  if command -v blood-dev >/dev/null 2>&1; then
    command -v blood-dev
    return
  fi
  if [[ -x "$HOME/.blood/bin/blood" ]]; then echo "$HOME/.blood/bin/blood"; return; fi
  echo "找不到 blood，请先把 Blood 加入 PATH。项目不会写入个人安装路径。" >&2
  exit 1
}

BLOOD_BIN="${BLOOD_BIN:-}"

ensure_blood() {
  [[ -n "$BLOOD_BIN" ]] || BLOOD_BIN="$(find_blood)"
}

read_pid() {
  local file="$1"
  [[ -f "$file" ]] && tr -d '[:space:]' < "$file" || true
}

alive() {
  local pid="${1:-}"
  [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null
}

owned() {
  local cmd
  alive "$2" || return 1
  cmd="$(ps -ww -p "$2" -o command=)" || return 1
  case "$1" in
    "$SERVER_PID") [[ "$cmd" == "$STATE/tabletalk-server" ]] ;;
    "$WEB_PID") [[ "$cmd" == *" -m http.server 4173 --bind 127.0.0.1 --directory $ROOT/dist/web" ]] ;;
    "$APP_PID") [[ "$cmd" == "$NATIVE" || "$cmd" == "$ROOT/dist/tabletalk.app/Contents/MacOS/tabletalk" ]] ;;
  esac
}

stop_one() {
  local file="$1"
  local pid
  pid="$(read_pid "$file")"
  if owned "$file" "$pid"; then
    kill "$pid" 2>/dev/null || true
    for _ in {1..20}; do
      alive "$pid" || break
      sleep 0.1
    done
    if owned "$file" "$pid"; then echo "进程仍在退出，请稍后重试" >&2; exit 1; fi
  fi
  rm -f "$file"
}

stop_all() {
  stop_one "$APP_PID"
  stop_one "$WEB_PID"
  stop_one "$SERVER_PID"
}

build_web() {
  ensure_blood
  echo "构建网页客户端..."
  (cd "$ROOT" && PATH="$(dirname "$BLOOD_BIN"):$PATH" python3 tools/web.py)
}

server_revision() {
  (cd "$ROOT/tabletalk-server" && python3 - <<'END'
import hashlib
from pathlib import Path
digest = hashlib.sha256()
for source in sorted(Path('.').rglob('*.blood')):
    digest.update(str(source).encode() + bytes(1))
    digest.update(hashlib.sha256(source.read_bytes()).digest())
print(digest.hexdigest())
END
  )
}

build_server() {
  ensure_blood
  echo "构建本地服务端..."
  (cd "$ROOT/tabletalk-server" && "$BLOOD_BIN" check && "$BLOOD_BIN" build -o "$STATE/tabletalk-server")
}

prepare_voice() {
  if [[ -n "${LIVEKIT_URL:-}${LIVEKIT_API_KEY:-}${LIVEKIT_API_SECRET:-}" ]]; then
    voice_mode=external
    if [[ -z "${LIVEKIT_URL:-}" || -z "${LIVEKIT_API_KEY:-}" || -z "${LIVEKIT_API_SECRET:-}" ]]; then
      echo "LiveKit 需要同时设置 URL、API Key 和 Secret" >&2
      exit 1
    fi
  elif [[ "${TABLETALK_VOICE:-auto}" != direct ]] && command -v docker >/dev/null && docker info >/dev/null 2>&1; then
    bash "$ROOT/tools/livekit.sh" start
    voice_mode=local
  else
    echo "未使用 LiveKit，采用 WebRTC 直连。"
    voice_mode=direct
  fi
}

start_server() {
  build_server
  umask 077
  (cd "$STATE"
    if [[ "$voice_mode" == local ]]; then
      export LIVEKIT_URL=ws://127.0.0.1:7880 LIVEKIT_API_KEY=tabletalklocal
      LIVEKIT_API_SECRET="$(cat "$STATE/livekit.key")"
      export LIVEKIT_API_SECRET
    fi
    exec nohup "$STATE/tabletalk-server") >"$SERVER_LOG" 2>&1 < /dev/null &
  echo $! > "$SERVER_PID"
  local pid="$(read_pid "$SERVER_PID")"
  for _ in {1..30}; do
    if alive "$pid" && curl -fsS http://127.0.0.1:8080/healthz >/dev/null 2>&1; then
      echo "$voice_mode" > "$STATE/voice.mode"
      echo "$revision" > "$STATE/server.revision"
      echo "服务端已启动: http://127.0.0.1:8080"
      return
    fi
    sleep 0.2
  done
  echo "服务端启动失败，请查看 $SERVER_LOG" >&2
  exit 1
}

start_web() {
  nohup python3 -m http.server 4173 --bind 127.0.0.1 --directory "$ROOT/dist/web" >"$WEB_LOG" 2>&1 < /dev/null &
  echo $! > "$WEB_PID"
  local pid="$(read_pid "$WEB_PID")"
  for _ in {1..20}; do
    if alive "$pid" && curl -fsS http://127.0.0.1:4173/ >/dev/null 2>&1; then
      echo "网页客户端已启动: http://127.0.0.1:4173"
      return
    fi
    sleep 0.1
  done
  echo "网页客户端启动失败，请查看 $WEB_LOG" >&2
  exit 1
}

start_desktop() {
  if [[ "$(uname -s)" != "Darwin" ]]; then
    echo "当前系统不是 macOS，跳过桌面客户端。"
    return
  fi
  # Both pages are generated together. The desktop copy embeds the WASM.
  (cd "$ROOT" && bash tools/macos.sh)
  cmp "$ROOT/dist/web/offline.html" "$ROOT/dist/tabletalk.app/Contents/Resources/index.html"
  nohup "$ROOT/dist/tabletalk.app/Contents/MacOS/tabletalk" >"$APP_LOG" 2>&1 < /dev/null &
  echo $! > "$APP_PID"
  sleep 1
  owned "$APP_PID" "$(read_pid "$APP_PID")" || { echo "桌面启动失败，请查看 $APP_LOG" >&2; exit 1; }
  echo "已启动 WebKit 桌面版（与网页共用界面）"
}

start_native() {
  (cd "$ROOT/tabletalk-app" && exec nohup "$NATIVE") >"$APP_LOG" 2>&1 </dev/null &
  echo $! > "$APP_PID"
  sleep 1
  owned "$APP_PID" "$(read_pid "$APP_PID")" || { echo "原生 UI 启动失败，请查看 $APP_LOG" >&2; exit 1; }
  echo "Blood 原生 UI 预览已启动"
}

status() {
  if owned "$SERVER_PID" "$(read_pid "$SERVER_PID")" && [[ -f "$STATE/voice.mode" ]]; then
    echo "语音模式 $(cat "$STATE/voice.mode")"
    if [[ "$(cat "$STATE/voice.mode")" == local ]]; then bash "$ROOT/tools/livekit.sh" status || true; fi
  fi
  for pair in "服务端:$SERVER_PID" "网页端:$WEB_PID" "桌面端:$APP_PID"; do
    name="${pair%%:*}"; file="${pair#*:}"; pid="$(read_pid "$file")"
    if owned "$file" "$pid"; then
      if [[ "$file" == "$APP_PID" ]]; then
        if [[ "$(ps -ww -p "$pid" -o command=)" == "$NATIVE" ]]; then
          name="原生 UI 预览"
        else
          name="WebKit 桌面版"
        fi
      fi
      echo "${name}运行中 PID=$pid"
    else
      echo "${name}未运行"
    fi
  done
}

reuse_service() {
  local file="$1" url="$2" pid
  pid="$(read_pid "$file")"
  owned "$file" "$pid" || return 1
  if ! curl --max-time 3 -fsS "$url" >/dev/null; then
    echo "已有服务未响应，为保留现场已停止启动。确认可清空内存数据后再执行 restart。" >&2
    exit 1
  fi
  echo "复用 $url PID=$pid"
}

command="${1:-start}"
native=false
case "$command" in
  start|restart)
    if [[ $# -gt 2 || ( $# -eq 2 && "$2" != "--desktop" ) ]]; then
      echo "日常调试请运行 bash tools/dev.sh start。原生 UI 试验请单独执行 preview-native。" >&2
      exit 2
    fi ;;
  preview-native) [[ $# == 1 ]] || exit 2; native=true ;;
  status) status; exit 0 ;;
  stop) [[ $# == 1 ]] || exit 2 ;;
  *) echo "用法: bash tools/dev.sh {start|restart|stop|status|preview-native}" >&2; exit 2 ;;
esac

if ! mkdir "$STATE/launch.lock" 2>/dev/null; then
  echo "已有开发脚本正在执行，请稍后再试。" >&2
  exit 1
fi
trap 'rmdir "$STATE/launch.lock"' EXIT

if [[ "$command" == stop ]]; then
  stop_all
  if [[ "$(cat "$STATE/voice.mode" 2>/dev/null || true)" == local ]]; then bash "$ROOT/tools/livekit.sh" stop; fi
  echo "开发环境已停止"
  exit 0
fi

revision="$(server_revision)"
if [[ "$command" != restart ]] && owned "$SERVER_PID" "$(read_pid "$SERVER_PID")"; then
  if [[ "$revision" != "$(cat "$STATE/server.revision" 2>/dev/null || true)" ]]; then
    echo "运行中的后端与当前源码不一致或缺少构建记录。请运行 bash tools/dev.sh restart，重启会清空会话和进行中的房间，旧内存版账号不会迁移。" >&2
    exit 1
  fi
fi
build_web
if $native; then
  (cd "$ROOT/tabletalk-app" && "$BLOOD_BIN" build tabletalk.main -o "$STATE/native-next")
fi
prepare_voice
if [[ "$command" == restart ]]; then
  stop_all
elif owned "$SERVER_PID" "$(read_pid "$SERVER_PID")" && [[ "$(cat "$STATE/voice.mode" 2>/dev/null || true)" != "$voice_mode" ]]; then
  echo "语音模式变更，请使用 bash tools/dev.sh restart 切换。" >&2
  exit 1
fi
reuse_service "$SERVER_PID" http://127.0.0.1:8080/healthz || start_server
reuse_service "$WEB_PID" http://127.0.0.1:4173/tabletalk.wasm || start_web
stop_one "$APP_PID"
if $native; then
  mkdir -p "$(dirname "$NATIVE")"
  mv "$STATE/native-next" "$NATIVE"
  if [[ "$(uname -s)" == Darwin ]]; then
    contents="$STATE/TabletalkPreview.app/Contents"
    mkdir -p "$contents/Resources"
    sed -e 's/org.ligson.tabletalk/org.ligson.tabletalk.preview/' -e 's/手谈/手谈原生预览/' -e 's/@VERSION@/1.0/g' \
      "$ROOT/tabletalk-app/platform/macos/Info.plist" > "$contents/Info.plist"
    cp "$ROOT/tabletalk-app/assets/brand/tabletalk-icon.icns" "$contents/Resources/"
  fi
  start_native
else
  start_desktop
fi
status
