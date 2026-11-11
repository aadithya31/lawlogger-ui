#!/bin/sh
set -e

HTML_DIR="/usr/share/nginx/html"
ENV_FILE="${ENV_PROD_PATH:-$HTML_DIR/env.prod}"
OUT_JS="$HTML_DIR/env-config.js"

# 1. If an external env.prod is mounted at /app/env.prod, sync it to web root
if [ -f "/app/env.prod" ] && [ "/app/env.prod" != "$HTML_DIR/env.prod" ]; then
  cp "/app/env.prod" "$HTML_DIR/env.prod"
  ENV_FILE="$HTML_DIR/env.prod"
fi

# 2. Load variables from env.prod if present (without overriding explicit docker -e / --env-file vars)
if [ -f "$ENV_FILE" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    trimmed=$(printf '%s' "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    case "$trimmed" in
      ""|\#*) continue ;;
    esac
    key=$(printf '%s' "$trimmed" | cut -d '=' -f 1 | sed 's/^export[[:space:]]*//;s/[[:space:]]*$//')
    val=$(printf '%s' "$trimmed" | cut -d '=' -f 2- | sed 's/^[[:space:]]*//;s/[[:space:]]*$//;s/^["'\'']//;s/["'\'']$//')
    eval "current_val=\${$key}"
    if [ -z "$current_val" ]; then
      export "$key=$val"
    fi
  done < "$ENV_FILE"
fi

# 3. Generate /usr/share/nginx/html/env-config.js from VITE_* and devMode environment variables
{
  echo "// Auto-generated at container runtime from env.prod / container environment"
  echo "window.__RUNTIME_CONFIG__ = {"
  env | grep -E '^(VITE_|devMode=|DEV_MODE=)' | while IFS='=' read -r k v; do
    escaped=$(printf '%s' "$v" | sed 's/\\/\\\\/g; s/"/\\"/g')
    echo "  \"$k\": \"$escaped\","
  done
  echo "  \"__SOURCE__\": \"container:env.prod\","
  echo "  \"__LOADED_AT__\": \"$(date -u +"%Y-%m-%dT%H:%M:%SZ")\""
  echo "};"
} > "$OUT_JS"

exec "$@"
