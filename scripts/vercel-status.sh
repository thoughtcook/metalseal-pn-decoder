#!/bin/bash
# 检查 Vercel 状态

echo "========================================"
echo "  Vercel 状态检查"
echo "========================================"
echo ""

# 检查登录状态
echo "🔑 登录状态:"
if vercel whoami &> /dev/null; then
    echo "  ✅ 已登录: $(vercel whoami)"
else
    echo "  ❌ 未登录"
    echo "  运行: ./scripts/vercel-login.sh"
fi
echo ""

# 检查项目链接状态
echo "📁 项目链接状态:"
cd "$(dirname "$0")/.."
if [ -f ".vercel/project.json" ]; then
    echo "  ✅ 已链接到 Vercel 项目"
    echo ""
    echo "  项目信息:"
    cat .vercel/project.json | grep -E '"projectId"|"orgId"' | sed 's/^/  /'
else
    echo "  ⚠️  未链接到 Vercel 项目"
    echo "  首次部署时会自动创建链接"
fi
echo ""

# 检查依赖
echo "📦 依赖状态:"
if [ -d "node_modules" ]; then
    echo "  ✅ 依赖已安装"
else
    echo "  ⚠️  依赖未安装"
    echo "  运行: npm install"
fi
echo ""

echo "========================================"





