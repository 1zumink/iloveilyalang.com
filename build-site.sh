#!/usr/bin/env bash
# Собирает то, что уходит на iloveilyalang.com (GitHub Pages через Actions), в папку _site:
#   корень — второй сайт из NEW_PORTFOLIO (index-2.html становится index.html, только страницы *-v2),
#   /v1/ — первый сайт из корня репозитория, чтобы старые ссылки не умерли.
# Исходники (NEW_PORTFOLIO/source, tools) и черновые страницы v2.0 не публикуются.
# Запуск: ./build-site.sh [папка-назначения]  (по умолчанию _site)
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-_site}"
rm -rf "$OUT"
mkdir -p "$OUT/v1"

# --- второй сайт в корень ---
rsync -a \
  --exclude '.DS_Store' --exclude 'source/' --exclude 'tools/' \
  --exclude '/index.html' --include 'case-*-v2.html' --exclude '/case-*.html' \
  NEW_PORTFOLIO/ "$OUT/"
mv "$OUT/index-2.html" "$OUT/index.html"
# ссылки «на главную» вели на index-2.html
perl -pi -e 's/index-2\.html/index.html/g' "$OUT"/*.html "$OUT"/javascripts/*.js

# --- первый сайт в /v1/ ---
rsync -a --exclude '.DS_Store' \
  index.html case-*.html cases fonts images javascripts stylesheets \
  "$OUT/v1/"

# --- 404: страница первого сайта, пути от /v1/, кнопка ведёт на новую главную ---
perl -pe 's#<head>#<head>\n    <base href="/v1/" />#; s#href="index\.html"#href="/"#' 404.html > "$OUT/404.html"
# старые страницы ссылаются на 404.html относительно себя
cp "$OUT/404.html" "$OUT/v1/404.html"

cp CNAME "$OUT/CNAME"
touch "$OUT/.nojekyll"
echo "Собрано в $OUT: $(find "$OUT" -type f | wc -l | tr -d ' ') файлов, $(du -sh "$OUT" | cut -f1)"
