# Vercel 集成指南 / Vercel Integration Guide

✅ **Vercel CLI 已安装到 Cursor 环境！**

## 🚀 快速开始

### 1. 登录 Vercel

在 Cursor 的终端中运行：

```bash
npm run vercel:login
```

或者直接运行：

```bash
vercel login
```

这会打开浏览器，让您选择登录方式：
- **GitHub**（推荐 - 可以自动同步代码）
- GitLab
- Bitbucket
- Email

### 2. 检查状态

```bash
npm run vercel:status
```

或

```bash
./scripts/vercel-status.sh
```

### 3. 部署到生产环境

```bash
npm run deploy
```

或

```bash
./scripts/vercel-deploy.sh
```

**首次部署时**，Vercel会问您几个问题：
- Set up and deploy? **Y**
- Which scope? 选择您的账号
- Link to existing project? **N** (首次部署选N)
- What's your project's name? **metalseal-pn-decoder** (或其他名称)
- In which directory is your code located? **./** (直接回车)

## 📋 可用的命令

### 通过 npm scripts：

```bash
npm run dev                 # 本地Python服务器（静态文件）
npm run dev:vercel          # Vercel开发服务器（支持API函数）
npm run deploy              # 部署到生产环境
npm run deploy:preview      # 部署预览版本
npm run vercel:login        # 登录Vercel
npm run vercel:status       # 检查Vercel状态
```

### 通过脚本：

```bash
./scripts/vercel-login.sh   # 登录Vercel
./scripts/vercel-deploy.sh  # 部署（带状态检查）
./scripts/vercel-dev.sh     # 本地开发服务器
./scripts/vercel-status.sh  # 状态检查
```

### 直接使用 Vercel CLI：

```bash
vercel                      # 部署预览版本
vercel --prod               # 部署到生产环境
vercel dev                  # 本地开发服务器
vercel ls                   # 列出所有部署
vercel logs                 # 查看日志
vercel env                  # 管理环境变量
vercel whoami               # 查看当前登录用户
```

## ⚙️ 配置环境变量

部署后，需要在 **Vercel Dashboard** 配置环境变量：

### 方式A：通过Web界面

1. 访问：https://vercel.com/dashboard
2. 选择您的项目
3. 进入 **Settings** → **Environment Variables**
4. 添加以下变量：

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### 方式B：通过CLI

```bash
cd "/Users/johnny/CodePlay/PN decoder"

# 添加环境变量
vercel env add SMTP_HOST
vercel env add SMTP_PORT
vercel env add SMTP_USER
vercel env add SMTP_PASS
```

## 🧪 本地测试 API 函数

使用 Vercel Dev 可以在本地测试 Serverless Functions：

```bash
npm run dev:vercel
```

这会启动一个本地服务器，**支持API函数调用**，地址通常是：
- http://localhost:3000

与普通的 Python HTTP Server 不同，Vercel Dev 可以运行 `/api/*` 路由。

## 📊 查看部署信息

### 列出所有部署

```bash
vercel ls
```

### 查看最新部署的日志

```bash
vercel logs
```

### 查看特定部署的日志

```bash
vercel logs <deployment-url>
```

## 🔄 自动部署（GitHub集成）

如果您使用GitHub登录，可以启用自动部署：

1. 将代码推送到GitHub
2. 在Vercel Dashboard中导入GitHub仓库
3. 每次推送到 `main` 分支，Vercel会自动部署

**优点：**
- ✅ 自动化部署流程
- ✅ 每个PR都有预览部署
- ✅ 回滚更简单
- ✅ 团队协作更方便

## 🛠️ 常用工作流

### 开发新功能

```bash
# 1. 本地开发（支持API测试）
npm run dev:vercel

# 2. 测试功能

# 3. 提交代码
git add .
git commit -m "feat: 添加新功能"
git push

# 4. 部署到生产
npm run deploy
```

### 快速预览

```bash
# 部署预览版本（不影响生产环境）
npm run deploy:preview
```

预览URL会自动生成，类似：
`https://metalseal-pn-decoder-abc123.vercel.app`

### 查看部署状态

```bash
npm run vercel:status
```

## 📁 项目结构

```
PN decoder/
├── api/                    # Vercel Serverless Functions
│   └── submit-inquiry.js   # 询价API
├── scripts/                # 部署脚本
│   ├── vercel-login.sh
│   ├── vercel-deploy.sh
│   ├── vercel-dev.sh
│   └── vercel-status.sh
├── vercel.json            # Vercel配置
├── package.json           # 依赖和脚本
├── index.html             # 首页
├── parker.html            # Parker解码器
├── htms.html             # HTMS解码器
└── locales/              # 翻译文件
```

## 🐛 故障排查

### 问题：`vercel: command not found`

**解决方案：**
```bash
npm install -g vercel
```

### 问题：API函数返回 500 错误

**解决方案：**
1. 检查Vercel Dashboard → Functions → Logs
2. 确认环境变量已配置
3. 检查Supabase连接

### 问题：本地 `vercel dev` 无法访问

**解决方案：**
1. 确保端口3000没有被占用
2. 检查 `.vercel` 文件夹是否存在
3. 尝试删除 `.vercel` 文件夹后重新运行

### 问题：部署后邮件无法发送

**解决方案：**
1. 检查环境变量是否正确配置
2. 在Vercel Dashboard → Settings → Environment Variables 确认
3. 重新部署（环境变量更改后需要重新部署）

## 📚 更多资源

- **Vercel文档**: https://vercel.com/docs
- **Vercel CLI文档**: https://vercel.com/docs/cli
- **Serverless Functions**: https://vercel.com/docs/functions
- **环境变量**: https://vercel.com/docs/projects/environment-variables

## 💡 提示

1. **始终测试预览版本**：使用 `vercel` 而不是 `vercel --prod` 先测试
2. **查看日志**：遇到问题时，`vercel logs` 是您的好朋友
3. **使用环境变量**：不要在代码中硬编码敏感信息
4. **GitHub集成**：强烈建议使用GitHub自动部署

---

**集成完成！** 🎉

现在您可以在Cursor中直接使用Vercel CLI管理部署了！





