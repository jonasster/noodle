#!/bin/sh
# Runs when the container starts (nginx's /docker-entrypoint.d). Writes this copy's settings
# from SOURCE_URL, HUB_URL and NOINDEX, so one image works for every install.
set -eu

html=${NOODLE_HTML_DIR:-/usr/share/nginx/html}
extra=${NOODLE_NGINX_DIR:-/etc/nginx/noodle}

# Only plain http(s) URLs without quotes or backslashes go into the page.
url_or_empty() {
  case "$1" in
    http://*|https://*)
      case "$1" in *[\"\'\\\<\>\ ]*) echo "" ;; *) echo "$1" ;; esac ;;
    *) echo "" ;;
  esac
}

source_url=$(url_or_empty "${SOURCE_URL:-}")
hub_url=$(url_or_empty "${HUB_URL:-}")

cat > "$html/config.js" <<JS
window.NOODLE_CONFIG = {
  sourceUrl: "$source_url",
  hubUrl: "$hub_url",
};
JS

mkdir -p "$extra"
if [ "${NOINDEX:-false}" = "true" ]; then
  echo 'add_header X-Robots-Tag "noindex, nofollow" always;' > "$extra/headers.conf"
  printf 'User-agent: *\nDisallow: /\n' > "$html/robots.txt"
else
  : > "$extra/headers.conf"
fi
