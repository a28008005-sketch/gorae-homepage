#!/usr/bin/env bash
# Daily News 새 호를 홈페이지(dailynews/)로 옮깁니다. 신문 만드는 폴더에서 완성된 파일만 복사하고, 다른 화면 파일은 건드리지 않습니다.
# 쓰는 법: tools/dailynews-add.sh <신문 폴더> <YYYY-MM-DD>
set -euo pipefail
src="$1"; id="$2"; here="$(cd "$(dirname "$0")/.." && pwd)/dailynews"
[[ "$id" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo "날짜 모양이 아닙니다: $id"; exit 1; }
grep -q "\"$id\"" "$src/issues/index.json" || { echo "index.json 에 $id 호가 없습니다"; exit 1; }
to="$here/issues/$id"; mkdir -p "$to/print" "$to/teacher"
# 화면 틀이 신문 폴더에 있으면 함께 맞춥니다.
for f in index.html render.js sheet.css; do [ -f "$src/$f" ] && cp "$src/$f" "$here/$f"; done
cp "$src/issues/$id/issue.json" "$to/"; cp "$src/issues/$id/"*.jpg "$to/"
[ -f "$src/issues/$id/film.mp4" ] && cp "$src/issues/$id/film.mp4" "$to/"
short="${id:2:2}${id:5:2}${id:8:2}"
for l in K1 G2 G3-4 G5-6; do
  cp "$src/issues/$id/print/$l.pdf" "$to/print/$l.pdf"
  cp "$src/out/${short}_${l}_"*.pdf "$to/teacher/$l.pdf"
done
cp "$src/issues/index.json" "$here/issues/index.json"
echo "Daily News $id 호를 옮겼습니다"
