# 部署和配置指南 / Deployment Guide

## ✅ 已完成的功能 / Completed Features

### Parker PN Decoder 页面
- ✅ PDF导出功能（包含logo和品牌信息）
- ✅ 询价表单弹窗（支持多个零件号和数量）
- ✅ Google reCAPTCHA v2 人机验证
- ✅ 后端API接收和存储询价数据
- ✅ 邮件发送功能（发送给Johnny和用户确认邮件）
- ✅ Supabase数据库集成
- ✅ 多语言支持（EN/中文/RU/FR/ES）

### 数据库
- ✅ Supabase项目已配置（metalsealpn）
- ✅ `inquiries` 表（客户信息）
- ✅ `inquiry_items` 表（零件号和数量）

## 📋 部署步骤 / Deployment Steps

### 1. 安装依赖 / Install Dependencies

```bash
cd "/Users/johnny/CodePlay/PN decoder"
npm install
```

这将安装：
- `@supabase/supabase-js` - Supabase客户端
- `nodemailer` - 邮件发送库

### 2. 配置环境变量 / Configure Environment Variables

在 **Vercel Dashboard** 中配置以下环境变量：

#### SMTP 邮件服务器配置

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

#### 如何获取Gmail App Password：
1. 启用两步验证：https://myaccount.google.com/security
2. 生成应用专用密码：https://myaccount.google.com/apppasswords
3. 使用生成的16位密码作为 `SMTP_PASS`

#### 其他SMTP服务商：
- **SendGrid**: `smtp.sendgrid.net` (port 587)
- **Mailgun**: `smtp.mailgun.org` (port 587)
- **AWS SES**: `email-smtp.us-east-1.amazonaws.com` (port 587)

### 3. 部署到Vercel / Deploy to Vercel

#### 方式A：使用Vercel CLI（推荐）

```bash
# 安装Vercel CLI
npm install -g vercel

# 登录Vercel
vercel login

# 部署
vercel
```

####方式B：通过GitHub自动部署

1. 将代码推送到GitHub
2. 在 [Vercel Dashboard](https://vercel.com) 导入项目
3. Vercel会自动检测配置并部署

### 4. 配置Vercel环境变量

1. 进入Vercel项目设置
2. 点击 **Settings** → **Environment Variables**
3. 添加以下变量：
   - `SMTP_HOST`
   - `SMTP_PORT`
   - `SMTP_USER`
   - `SMTP_PASS`

## 🧪 本地测试 / Local Testing

### 测试前端功能（不含邮件发送）

```bash
python3 -m http.server 8000
# 访问 http://localhost:8000/parker.html
```

**注意**：本地测试时，询价提交会失败，因为API函数需要在Vercel环境中运行。

### 测试PDF导出

1. 打开 `http://localhost:8000/parker.html`
2. 输入零件号并解码
3. 点击"Export PDF"按钮
4. 检查下载的PDF文件

## 📊 数据库查询 / Database Queries

### 查看所有询价记录

```sql
SELECT 
  i.id,
  i.created_at,
  i.company_name,
  i.contact_name,
  i.email,
  i.decoder_type,
  i.status
FROM inquiries i
ORDER BY i.created_at DESC;
```

### 查看询价详情（包含零件号）

```sql
SELECT 
  i.company_name,
  i.contact_name,
  i.email,
  ii.part_number,
  ii.quantity,
  i.created_at
FROM inquiries i
JOIN inquiry_items ii ON i.id = ii.inquiry_id
ORDER BY i.created_at DESC;
```

## 🔒 安全配置 / Security

### reCAPTCHA密钥已配置
- Site Key: `6LeU9iIsAAAAABJTULfVUgZJ6Dm_9jXf5Mk_1HMG`
- Secret Key: `6LeU9iIsAAAAAFQTzcGj9WpzAXTMYkoD8aTI_Aol`

### Supabase配置
- URL: `https://kjykztufxokekrmxxoia.supabase.co`
- Anon Key: 已内置在API代码中

## 📝 待办事项 / TODO

- [ ] 将相同功能复制到 `htms.html`
- [ ] 测试完整的询价流程
- [ ] 测试邮件发送功能
- [ ] 优化移动端弹窗体验
- [ ] 添加询价成功/失败的友好提示

## 🐛 故障排查 / Troubleshooting

### 问题：询价提交失败
- 检查Vercel环境变量是否配置正确
- 检查reCAPTCHA是否通过验证
- 查看Vercel函数日志：Dashboard → Functions → Logs

### 问题：邮件未发送
- 检查SMTP配置是否正确
- 检查Gmail是否启用了"不够安全的应用访问"
- 使用Gmail App Password而不是账号密码

### 问题：PDF导出失败
- 检查浏览器控制台是否有JavaScript错误
- 确认jsPDF库已正确加载
- 检查logo图片是否存在

## 📧 联系支持 / Support

如有问题，请联系：**johnny@sonkit.cn**





