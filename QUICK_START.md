# 快速开始指南 / Quick Start Guide

## ✅ 当前状态

### 已完成：
- ✅ Vercel CLI 已安装（v49.1.1）
- ✅ 项目依赖已安装
- ✅ Supabase数据库已配置
- ✅ Parker页面功能已完成
  - PDF导出
  - 询价表单
  - reCAPTCHA验证
  - 后端API
- ✅ 部署脚本已创建

### 待完成：
- ⏳ Vercel登录
- ⏳ HTMS页面功能
- ⏳ 配置SMTP环境变量
- ⏳ 首次部署

---

## 🚀 下一步操作

### 步骤1：登录Vercel（必需）

在Cursor终端中运行：

```bash
npm run vercel:login
```

或

```bash
vercel login
```

这会打开浏览器，**建议选择GitHub登录**（方便后续自动部署）。

登录后，运行以下命令验证：

```bash
vercel whoami
```

---

### 步骤2：测试Parker页面（可选，但推荐）

#### 本地测试（静态功能）

```bash
# 启动本地服务器
python3 -m http.server 8000

# 在浏览器打开
open http://localhost:8000/parker.html
```

**可测试功能：**
- ✅ PDF导出
- ✅ 询价表单UI
- ❌ 询价提交（需要Vercel环境）

#### 使用Vercel Dev测试（完整功能）

```bash
npm run dev:vercel
```

这会启动本地Vercel开发服务器，**支持API函数**。

访问：http://localhost:3000/parker.html

**可测试功能：**
- ✅ PDF导出
- ✅ 询价表单UI
- ✅ 询价提交（需要配置本地环境变量）

---

### 步骤3：部署到Vercel

#### 首次部署

```bash
npm run deploy
```

或

```bash
./scripts/vercel-deploy.sh
```

**首次部署会询问：**
1. **Set up and deploy?** → 输入 `Y`
2. **Which scope?** → 选择您的账号
3. **Link to existing project?** → 输入 `N`（首次部署）
4. **Project name?** → 输入 `metalseal-pn-decoder`（或其他名称）
5. **Directory?** → 直接按回车（使用当前目录 `./`）

部署完成后，Vercel会给您两个URL：
- **Production**: https://metalseal-pn-decoder.vercel.app
- **Dashboard**: https://vercel.com/your-username/metalseal-pn-decoder

---

### 步骤4：配置环境变量（必需）

部署后，**必须配置SMTP环境变量**才能发送询价邮件。

#### 获取Gmail App Password：

1. 访问：https://myaccount.google.com/security
2. 启用**两步验证**
3. 访问：https://myaccount.google.com/apppasswords
4. 生成新的应用专用密码（16位）
5. 复制密码备用

#### 在Vercel Dashboard配置：

1. 访问：https://vercel.com/dashboard
2. 选择您的项目：`metalseal-pn-decoder`
3. 进入：**Settings** → **Environment Variables**
4. 添加以下变量：

| Name | Value | Environment |
|------|-------|-------------|
| `SMTP_HOST` | `smtp.gmail.com` | Production, Preview, Development |
| `SMTP_PORT` | `587` | Production, Preview, Development |
| `SMTP_USER` | `your-email@gmail.com` | Production, Preview, Development |
| `SMTP_PASS` | `生成的16位密码` | Production, Preview, Development |

**⚠️ 重要：配置后需要重新部署！**

```bash
npm run deploy
```

---

### 步骤5：测试完整流程

1. 访问生产环境URL
2. 打开Parker或HTMS页面
3. 输入零件号并解码
4. 点击"Export PDF" - 应该下载PDF文件
5. 点击"Send Inquiry" - 填写表单并提交
6. 检查您的邮箱（johnny@sonkit.cn）- 应该收到询价通知
7. 检查用户邮箱 - 应该收到确认邮件

---

## 📋 常用命令速查

### 开发

```bash
# 本地静态服务器（不支持API）
npm run dev

# Vercel开发服务器（支持API）
npm run dev:vercel
```

### 部署

```bash
# 部署预览版本
npm run deploy:preview

# 部署到生产环境
npm run deploy
```

### 管理

```bash
# 检查Vercel状态
npm run vercel:status

# 查看部署列表
vercel ls

# 查看日志
vercel logs

# 管理环境变量
vercel env ls
```

---

## 🎯 完成HTMS页面

Parker页面功能已完成，下一步需要：

1. 将相同功能复制到 `htms.html`
2. 添加HTMS翻译键到locale文件
3. 调整按钮样式（HTMS蓝色主题）
4. 测试完整流程

**需要继续吗？**

---

## 📞 获取帮助

### Vercel相关

- 文档：https://vercel.com/docs
- CLI文档：https://vercel.com/docs/cli
- 社区：https://github.com/vercel/vercel/discussions

### 项目相关

- 详细文档：查看 `DEPLOYMENT.md`
- Vercel集成：查看 `VERCEL_INTEGRATION.md`
- 问题反馈：johnny@sonkit.cn

---

**🎉 准备就绪！现在只需登录Vercel并部署即可！**





