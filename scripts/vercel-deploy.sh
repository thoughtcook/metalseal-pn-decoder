#!/bin/bash
# Vercel 部署脚本

echo "========================================"
echo "  MetalSeal PN Decoder - Vercel 部署"
echo "========================================"
echo ""

# 检查是否登录
if ! vercel whoami &> /dev/null; then
    echo "❌ 未登录 Vercel"
    echo "请先运行: ./scripts/vercel-login.sh"
    exit 1
fi

echo "✅ 已登录 Vercel: $(vercel whoami)"
echo ""

# 切换到项目目录
cd "$(dirname "$0")/.."

# 检查是否已安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
    echo ""
fi

# 部署
echo "🚀 开始部署..."
echo ""
vercel --prod

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "记得在 Vercel Dashboard 配置环境变量："
echo "  SMTP_HOST"
echo "  SMTP_PORT"
echo "  SMTP_USER"
echo "  SMTP_PASS"
echo ""
echo "配置地址: https://vercel.com/dashboard"





