# Build with the Linux binary matching the target architecture.
ARG BASE_IMAGE=debian:bookworm-slim
FROM ${BASE_IMAGE}
RUN set -eu; \
    if ! (command -v sqlite3 && command -v curl && test -s /etc/ssl/certs/ca-certificates.crt); then \
        apt-get update; \
        apt-get install -y --no-install-recommends sqlite3 curl ca-certificates; \
        rm -rf /var/lib/apt/lists/*; \
    fi; \
    mkdir -p /state /logs /config /app/web; chown 10001:10001 /state /logs
COPY tabletalk-server /app/tabletalk-server
COPY index.html tabletalk.wasm admin.html /app/web/
COPY start.sh /app/start.sh
RUN chmod 0555 /app/tabletalk-server /app/start.sh && chmod 0444 /app/web/*
ENV TABLETALK_BIND_ALL=1 TABLETALK_WEB_ROOT=/app/web
WORKDIR /state
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=6s --start-period=5s --retries=3 \
  CMD ["curl","-fsS","--max-time","4","http://127.0.0.1:8080/api/v1/healthz"]
ENTRYPOINT ["/app/start.sh"]
