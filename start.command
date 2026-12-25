#!/bin/bash
# 双击即可打开汐见街：按需安装依赖，构建，启动本地预览并打开浏览器。关掉窗口或按 Ctrl+C 结束。
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "需要先安装 Node.js 22 或更高版本：https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm ci || exit 1
npm run build || exit 1
exec npx vite preview --host 127.0.0.1 --port 4318 --strictPort --open
