# ClaudeViewer (BigFlubba fork) — optional self-hosted deployment.
# The viewer is a single static HTML file; nginx just serves it.
# The app itself stays fully local-first: all data processing happens
# in the visitor's browser, nothing is stored or logged server-side.
#
#   docker compose up -d --build     # build locally, serve on :8080
FROM nginx:1.27-alpine

COPY claude_viewer.html /usr/share/nginx/html/index.html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ > /dev/null 2>&1 || exit 1