#!/bin/sh
# 一条命令重建 hero 资产：手绘贴图（numpy + Pillow）→ Blender 无头导出 GLB → 直接写入 public/models/hero/。
# 用法：assets-src/rebuild.sh <资产目录名> [preview]   例：assets-src/rebuild.sh hero_bridge
#   preview：不导出，只在 assets-src/<资产>/out/ 渲染 6 个角度的卡通预览。
# 解释器可用环境变量覆盖：TEX_PYTHON（默认 /opt/anaconda3/bin/python3）、BLENDER（默认 ~/CreativeStudio/bin/blender）。
set -e
ASSET="$1"
MODE="${2:-export}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/assets-src/$ASSET"
SHORT="${ASSET#hero_}"
PY="${TEX_PYTHON:-/opt/anaconda3/bin/python3}"
BL="${BLENDER:-$HOME/CreativeStudio/bin/blender}"
[ -d "$SRC" ] || { echo "没有这个资产目录：$SRC" >&2; exit 1; }
[ -f "$SRC/make_tex.py" ] && "$PY" "$SRC/make_tex.py"
if [ "$MODE" = "preview" ]; then
  "$BL" -b -P "$SRC/build_$SHORT.py" -- preview
else
  HERO_OUT="$ROOT/public/models/hero/hero_$SHORT.glb" "$BL" -b -P "$SRC/build_$SHORT.py"
fi
