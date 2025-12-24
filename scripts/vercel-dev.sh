#!/bin/bash
# Vercel 本地开发服务器

echo "========================================"
echo "  Vercel 本地开发服务器"
echo "========================================"
echo ""
echo "启动本地开发服务器（支持Serverless Functions）..."
echo ""

# 切换到项目目录
cd "$(dirname "$0")/.."

# 检查是否已安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
    echo ""
fi

# 启动开发服务器
vercel dev

echo ""
echo "本地服务器已停止"





