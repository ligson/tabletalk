#!/bin/sh
set -eu
umask 077
if [ -n "${LIVEKIT_URL:-}" ]; then
    export TABLETALK_MEDIA_FILE=/config/media.json
    test -r "$TABLETALK_MEDIA_FILE" || { echo "Missing config/media.json" >&2; exit 1; }
fi
if [ "${ENABLE_ADMIN:-0}" = 1 ]; then
    export TABLETALK_ADMIN_FILE=/admin-state/admin.json
    test -r "$TABLETALK_ADMIN_FILE" || { echo "Missing config/admin/admin.json" >&2; exit 1; }
fi
printf '%s starting tabletalk-server\n' "$(date -u +%FT%TZ)" >>/logs/server.log
exec /app/tabletalk-server >>/logs/server.log 2>&1
