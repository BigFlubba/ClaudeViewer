# ClaudeViewer (BigFlubba fork) — optional self-hosted deployment.
#
# A stdlib-only Python server that serves the single-file viewer AND stores
# complete exports on the server's disk (named volume), so imports survive
# between visits and can be re-opened from any browser on the network.
# All parsing/rendering still happens in the visitor's browser — the
# container only holds files.
#
#   docker compose up -d --build        # serve on http://localhost:8080
#
# Env:
#   CV_PORT       (default 8080)
#   CV_DATA_DIR   (default /data — mounted as a volume by docker-compose.yml)
#   CV_ENABLE_DB  "true" to keep a SQLite index of the stored exports
FROM python:3.12-alpine

WORKDIR /app
COPY claude_viewer.html /app/claude_viewer.html
COPY server/app.py /app/server/app.py

ENV CV_PORT=8080 CV_DATA_DIR=/data CV_ENABLE_DB=false
VOLUME /data
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/config > /dev/null 2>&1 || exit 1

CMD ["python", "server/app.py"]