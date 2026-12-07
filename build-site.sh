#!/usr/bin/env bash
# Собирает то, что уходит на iloveilyalang.com (GitHub Pages через Actions), в папку _site:
# основной сайт из папки site/. Исходники (src/ — исходные кейсы для генератора,
# source/ — видео и картинки-заготовки, tools/ — скрипты) не публикуются.
# Старые версии (old/) лежат в репозитории как архив и не публикуются.
# Запуск: ./build-site.sh [папка-назначения]  (по умолчанию _site)
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-_site}"
rm -rf "$OUT"
mkdir -p "$OUT"

rsync -a \
  --exclude '.DS_Store' --exclude '/src/' --exclude '/source/' --exclude '/tools/' \
  site/ "$OUT/"

cp CNAME "$OUT/CNAME"
touch "$OUT/.nojekyll"
echo "Собрано в $OUT: $(find "$OUT" -type f | wc -l | tr -d ' ') файлов, $(du -sh "$OUT" | cut -f1)"
