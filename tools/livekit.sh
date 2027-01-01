#!/usr/bin/env bash
# Local-only media service. No public ports or built-in development credentials.
set -euo pipefail
cd "$(dirname "$0")/.."
state="$PWD/.dev"
mkdir -p "$state"
umask 077
name=tabletalk-livekit-dev
image=livekit/livekit-server:v1.14.1
case "${1:-status}" in
  start)
    if docker inspect "$name" >/dev/null 2>&1; then
      if [[ "$(docker inspect -f '{{index .Config.Labels "tabletalk.local"}}' "$name")" != "$state" || ! -s "$state/livekit.key" ]]; then
        echo "同名 LiveKit 容器不属于本工作区或密钥缺失" >&2
        exit 1
      fi
    fi
    if [[ ! -s "$state/livekit.key" ]]; then
      openssl rand -hex 32 >"$state/livekit.key"
    fi
    chmod 600 "$state/livekit.key"
    cat >"$state/livekit.yaml" <<YAML
port: 7880
rtc:
  node_ip: 127.0.0.1
  use_external_ip: false
  tcp_port: 7881
  udp_port: 7882
  enable_loopback_candidate: false
keys:
  tabletalklocal: $(cat "$state/livekit.key")
YAML
    if ! docker inspect "$name" >/dev/null 2>&1; then
      docker run -d --rm --name "$name" --label "tabletalk.local=$state" \
        -p 127.0.0.1:7880:7880 -p 127.0.0.1:7881:7881 -p 127.0.0.1:7882:7882/udp \
        -v "$state/livekit.yaml:/etc/tabletalk.yaml:ro" "$image" --config /etc/tabletalk.yaml >/dev/null
    fi
    for i in {1..40}; do
      if curl -fsS --max-time 1 http://127.0.0.1:7880/ >/dev/null 2>&1; then
        echo "LiveKit 本机服务已就绪"
        exit 0
      fi
      sleep .25
    done
    echo "LiveKit 启动失败，请检查容器日志" >&2; exit 1 ;;
  stop)
    if [[ "$(docker inspect -f '{{index .Config.Labels "tabletalk.local"}}' "$name" 2>/dev/null || true)" == "$state" ]]; then
      docker stop "$name" >/dev/null
    fi ;;
  status) docker ps --filter "name=^/$name$" --format '{{.Names}} {{.Status}}' ;;
  *) exit 2 ;;
esac
