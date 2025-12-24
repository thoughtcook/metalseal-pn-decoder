#!/bin/bash
# Vercel 登录脚本

echo "========================================"
echo "  Vercel CLI 登录"
echo "========================================"
echo ""
echo "即将打开浏览器进行登录..."
echo "请选择您的登录方式："
echo "  - GitHub (推荐)"
echo "  - GitLab"
echo "  - Bitbucket"
echo "  - Email"
echo ""

vercel login

echo ""
echo "登录完成！"
echo "运行 'vercel whoami' 检查登录状态"





