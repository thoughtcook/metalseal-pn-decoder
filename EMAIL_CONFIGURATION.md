# 📧 邮件配置指南 / Email Configuration Guide

## ⚠️ 重要提示

**如果您遇到 "Greeting never received" 或连接超时错误，强烈推荐使用SendGrid API而不是SMTP。**

SendGrid在Vercel上更稳定可靠，配置也更简单。请查看：[SENDGRID_SETUP.md](./SENDGRID_SETUP.md)

---

## 📋 需要配置的环境变量

### 方式A：SendGrid API（推荐 ⭐）

只需要1个环境变量：
- `SENDGRID_API_KEY` - SendGrid API密钥

详细配置请查看：[SENDGRID_SETUP.md](./SENDGRID_SETUP.md)

### 方式B：SMTP（传统方式）

需要4个环境变量：

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `SMTP_HOST` | SMTP服务器地址 | `smtp.chengmail.cn` 或 `smtp.gmail.com` |
| `SMTP_PORT` | SMTP端口 | `465` (SSL) 或 `587` (TLS) |
| `SMTP_USER` | 发送邮件的邮箱地址 | `your-email@company.com` |
| `SMTP_PASS` | 邮箱密码 | `your-password` |

**端口说明：**
- **端口465**：使用SSL加密（`secure: true`）- 适用于公司邮箱如 chengmail.cn
- **端口587**：使用TLS加密（`secure: false`, `requireTLS: true`）- 适用于Gmail等
- **端口25**：被Vercel阻止，不能使用

---

## 🎯 方式一：使用公司邮箱（如 chengmail.cn / Google Workspace）

### ⚠️ 重要：Google Workspace 需要应用专用密码

如果您的公司邮箱使用 **Google Workspace**（即使域名是 `@company.com`），您需要：

1. **启用两步验证**
2. **生成应用专用密码**（不能使用普通密码）

### 配置步骤

#### 步骤1：生成应用专用密码（如果是 Google Workspace）

如果您的邮箱是 Google Workspace（即使域名不是 gmail.com），需要生成应用专用密码：

1. **访问 Google 账号设置**
   - 访问：https://myaccount.google.com/security
   - 或访问：https://myaccount.google.com/apppasswords

2. **启用两步验证**（如果未启用）
   - 找到 **"两步验证"** 部分
   - 点击 **"开始使用"** 并按照提示完成设置

3. **生成应用专用密码**
   - 访问：https://myaccount.google.com/apppasswords
   - 选择应用：**"邮件"**
   - 选择设备：**"其他（自定义名称）"**
   - 输入名称：`MetalSeal Decoder`
   - 点击 **"生成"**
   - **复制生成的16位密码**（格式：`abcd efgh ijkl mnop`，使用时去掉空格）

#### 步骤2：在Vercel Dashboard配置环境变量

访问：https://vercel.com/thoughtcooks-projects/metalseal-pn-decoder/settings/environment-variables

   #### 变量1：SMTP_HOST
   - **Name**: `SMTP_HOST`
   - **Value**: 
     - 如果是 Google Workspace：`smtp.gmail.com`
     - 如果是其他邮箱服务器：`smtp.chengmail.cn`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量2：SMTP_PORT
   - **Name**: `SMTP_PORT`
   - **Value**: `465`（SSL端口，推荐）或 `587`（TLS端口）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development
   
   ⚠️ **注意**：端口465使用SSL加密，代码会自动检测并配置正确的加密方式。

   #### 变量3：SMTP_USER
   - **Name**: `SMTP_USER`
   - **Value**: `your-email@company.com`（您的完整邮箱地址）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量4：SMTP_PASS
   - **Name**: `SMTP_PASS`
   - **Value**: 
     - **如果是 Google Workspace**：使用步骤1生成的应用专用密码（16位，去掉空格）
     - **如果是其他邮箱服务器**：使用您的邮箱密码
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量3：SMTP_USER
   - **Name**: `SMTP_USER`
   - **Value**: `your-email@company.com`（您的邮箱地址）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量4：SMTP_PASS
   - **Name**: `SMTP_PASS`
   - **Value**: `your-password`（您的邮箱密码）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

2. **重新部署**

   配置环境变量后，**必须重新部署**才能生效。

---

## 🎯 方式二：使用Gmail

### 步骤1：启用Gmail两步验证

1. 访问：https://myaccount.google.com/security
2. 找到 **"两步验证"** 部分
3. 如果未启用，点击 **"开始使用"** 并按照提示完成设置
4. **重要**：必须启用两步验证才能生成应用专用密码

### 步骤2：生成应用专用密码（App Password）

1. 访问：https://myaccount.google.com/apppasswords
   - 如果直接访问不了，可以：
     - 访问：https://myaccount.google.com/security
     - 找到 **"两步验证"** → 点击 **"应用专用密码"**

2. 选择应用和设备：
   - **应用**：选择 "邮件"
   - **设备**：选择 "其他（自定义名称）"
   - 输入名称：`MetalSeal Decoder`

3. 点击 **"生成"**

4. **复制生成的16位密码**（格式类似：`abcd efgh ijkl mnop`）
   - ⚠️ **重要**：这个密码只显示一次，请立即复制保存
   - 使用时会去掉空格：`abcdefghijklmnop`

### 步骤3：在Vercel Dashboard配置环境变量

1. **访问Vercel Dashboard**
   ```
   https://vercel.com/thoughtcooks-projects/metalseal-pn-decoder/settings/environment-variables
   ```

2. **添加环境变量**（点击 "Add New" 按钮，逐个添加）：

   #### 变量1：SMTP_HOST
   - **Name**: `SMTP_HOST`
   - **Value**: `smtp.gmail.com`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量2：SMTP_PORT
   - **Name**: `SMTP_PORT`
   - **Value**: `587` ⚠️ **必须是587，不能是25（Vercel会阻止端口25）**
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量3：SMTP_USER
   - **Name**: `SMTP_USER`
   - **Value**: `your-email@gmail.com`（您的Gmail地址）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量4：SMTP_PASS
   - **Name**: `SMTP_PASS`
   - **Value**: `abcdefghijklmnop`（步骤2生成的16位应用专用密码，去掉空格）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

3. **保存所有变量**

### 步骤4：重新部署

配置环境变量后，**必须重新部署**才能生效：

```bash
cd "/Users/johnny/CodePlay/PN decoder"
npm run deploy
```

或者通过Vercel Dashboard：
- 进入 **Deployments** 标签
- 找到最新部署
- 点击右侧 `...` → **Redeploy**

---

## 🎯 方式二：使用SendGrid（专业邮件服务）

如果您不想使用Gmail，可以使用SendGrid（每天100封免费邮件）：

### 步骤1：注册SendGrid账号

1. 访问：https://signup.sendgrid.com/
2. 注册免费账号
3. 完成邮箱验证

### 步骤2：创建API Key

1. 登录SendGrid Dashboard
2. 进入：**Settings** → **API Keys**
3. 点击 **"Create API Key"**
4. 选择权限：**Full Access** 或 **Restricted Access**（选择 Mail Send）
5. 复制生成的API Key

### 步骤3：配置环境变量

在Vercel Dashboard添加：

| 变量名 | 值 |
|--------|-----|
| `SMTP_HOST` | `smtp.sendgrid.net` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `apikey`（固定值） |
| `SMTP_PASS` | `您的SendGrid API Key` |

### 步骤4：重新部署

---

## 🎯 方式三：使用Mailgun

### 配置环境变量：

| 变量名 | 值 |
|--------|-----|
| `SMTP_HOST` | `smtp.mailgun.org` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `postmaster@your-domain.mailgun.org` |
| `SMTP_PASS` | `您的Mailgun SMTP密码` |

---

## 🎯 方式四：使用AWS SES

### 配置环境变量：

| 变量名 | 值 |
|--------|-----|
| `SMTP_HOST` | `email-smtp.us-east-1.amazonaws.com`（根据您的区域调整） |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `您的AWS SES SMTP用户名` |
| `SMTP_PASS` | `您的AWS SES SMTP密码` |

---

## ✅ 验证配置

### 方法1：测试询价提交

1. 访问：https://www.metalseal-pn-decoder.com/parker.html
2. 解码一个零件号
3. 点击"发送询价"
4. 填写表单并提交
5. 检查：
   - ✅ 您的邮箱（johnny@sonkit.cn）应该收到询价通知
   - ✅ 用户邮箱应该收到确认邮件

### 方法2：查看Vercel日志

如果邮件发送失败，查看日志：

```bash
cd "/Users/johnny/CodePlay/PN decoder"
vercel logs --prod
```

或者访问Vercel Dashboard：
- **Functions** → **submit-inquiry** → **Logs**

---

## 🐛 常见问题排查

### ⚠️ 重要：端口25被阻止

**Vercel和其他云服务提供商都会阻止端口25**，这是为了防止垃圾邮件。

**解决方案：**
- ✅ **必须使用端口587（TLS）** 或 **465（SSL）**
- ❌ **不要使用端口25**

如果看到错误：`connect ETIMEDOUT ...:25`，说明环境变量 `SMTP_PORT` 可能被设置为25。

**修复步骤：**
1. 在Vercel Dashboard检查 `SMTP_PORT` 环境变量
2. 确保值为 `587`（不是 `25`）
3. 重新部署项目

### 问题1：邮件未发送

**检查清单：**
- [ ] 环境变量是否已配置？
- [ ] **SMTP_PORT 是否为587（不是25）？** ⚠️
- [ ] 是否已重新部署？
- [ ] SMTP_USER 是否正确？
- [ ] SMTP_PASS 是否正确（Gmail需要使用应用专用密码）？
- [ ] 查看Vercel日志是否有错误信息

### 问题2：Gmail/Google Workspace 认证失败

**错误信息：**
- `534-5.7.9 Application-specific password required`
- `Invalid login: 534-5.7.9`
- `EAUTH` 错误代码

**原因：**
- Google Workspace（即使使用公司域名）需要应用专用密码
- 不能使用普通账号密码
- 必须启用两步验证

**解决方案：**

1. **确认是否使用 Google Workspace**
   - 检查邮箱登录页面是否是 Google 登录页面
   - 或者检查 SMTP 服务器地址是否是 `smtp.gmail.com`

2. **生成应用专用密码**
   - 访问：https://myaccount.google.com/apppasswords
   - 如果无法访问，先启用两步验证：https://myaccount.google.com/security
   - 选择应用：**"邮件"**
   - 选择设备：**"其他（自定义名称）"** → 输入 `MetalSeal Decoder`
   - 点击 **"生成"**
   - **复制16位密码**（格式：`abcd efgh ijkl mnop`）

3. **更新环境变量**
   - 在 Vercel Dashboard 更新 `SMTP_PASS`：
     - 使用生成的应用专用密码（去掉空格）
     - 例如：`abcdefghijklmnop`

4. **确认其他环境变量**
   - `SMTP_HOST` = `smtp.gmail.com`（Google Workspace）
   - `SMTP_PORT` = `465` 或 `587`
   - `SMTP_USER` = 您的完整邮箱地址（如 `johnny@sonkit.cn`）

5. **重新部署**
   - 更新环境变量后，必须重新部署才能生效

### 问题3：Greeting never received / 连接超时

**错误信息：**
- `Error: Greeting never received`
- `Error: connect ETIMEDOUT`
- `Error: ETIMEDOUT`

**原因：**
- Gmail SMTP在Vercel上可能不稳定
- 网络连接问题
- SMTP服务器地址或端口配置错误

**解决方案（推荐）：**
1. **切换到SendGrid API**（最可靠）
   - 查看：[SENDGRID_SETUP.md](./SENDGRID_SETUP.md)
   - 只需要配置 `SENDGRID_API_KEY` 一个环境变量
   - 在Vercel上更稳定

2. **如果继续使用SMTP：**
   - 检查 `SMTP_HOST` 是否正确（Gmail: `smtp.gmail.com`）
   - 检查 `SMTP_PORT` 是否为 `587`（不是25）
   - 确认 `SMTP_USER` 和 `SMTP_PASS` 正确
   - 尝试使用SendGrid SMTP（更稳定）：
     - `SMTP_HOST`: `smtp.sendgrid.net`
     - `SMTP_PORT`: `587`
     - `SMTP_USER`: `apikey`
     - `SMTP_PASS`: `您的SendGrid API Key`

### 问题3：邮件进入垃圾箱

**解决方案：**
- 检查SPF/DKIM记录（如果使用自定义域名）
- 使用专业的邮件服务（SendGrid/Mailgun）
- 确保发件人地址是真实的邮箱地址

---

## 📊 邮件发送流程

当用户提交询价时：

1. **前端验证**
   - reCAPTCHA验证
   - 表单字段验证

2. **后端处理**
   - 验证reCAPTCHA token
   - 保存数据到Supabase数据库
   - 发送两封邮件：
     - 📧 **给您**：询价详情（包含所有零件号和客户信息）
     - 📧 **给用户**：确认邮件（告知已收到询价）

3. **邮件内容**
   - 发送给您的邮件包含：公司名、联系人、邮箱、电话、所有零件号和数量
   - 发送给用户的邮件是确认信息

---

## 🔒 安全建议

1. **不要将密码提交到Git**
   - 环境变量已自动忽略（`.env.local` 在 `.gitignore` 中）

2. **定期更换密码**
   - 建议每3-6个月更换一次应用专用密码

3. **使用环境变量**
   - 永远不要在代码中硬编码密码
   - 使用Vercel的环境变量功能

---

## 📞 需要帮助？

如果遇到问题：
1. 查看Vercel函数日志
2. 检查环境变量配置
3. 验证SMTP服务器连接
4. 联系支持：johnny@sonkit.cn

---

## 🎯 快速配置清单

- [ ] 启用Gmail两步验证
- [ ] 生成Gmail应用专用密码
- [ ] 在Vercel Dashboard添加4个环境变量
- [ ] 重新部署项目
- [ ] 测试询价提交功能
- [ ] 验证邮件是否收到

---

**配置完成后，您的询价功能就可以正常发送邮件了！** 🎉


