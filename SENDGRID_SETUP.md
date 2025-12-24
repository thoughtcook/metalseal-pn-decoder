# 🚀 SendGrid 配置指南（推荐方案）

## ⚠️ 为什么推荐SendGrid？

Gmail SMTP在Vercel上经常出现连接问题（"Greeting never received"错误），而SendGrid是专业的邮件服务，在Vercel上更稳定可靠。

**SendGrid优势：**
- ✅ 每天100封免费邮件（足够使用）
- ✅ 在Vercel上稳定可靠
- ✅ 使用API而不是SMTP，避免连接问题
- ✅ 专业的邮件送达率
- ✅ 详细的发送统计

---

## 📋 快速配置步骤

### 步骤1：注册SendGrid账号

1. 访问：https://signup.sendgrid.com/
2. 点击 **"Start for free"**
3. 填写注册信息：
   - Email地址
   - 密码
   - 公司名称（可选）
4. 完成邮箱验证

### 步骤2：创建API Key

1. **登录SendGrid Dashboard**
   - 访问：https://app.sendgrid.com/

2. **进入API Keys设置**
   - 左侧菜单：**Settings** → **API Keys**
   - 或直接访问：https://app.sendgrid.com/settings/api_keys

3. **创建API Key**
   - 点击 **"Create API Key"** 按钮
   - **API Key Name**: `MetalSeal Decoder`
   - **API Key Permissions**: 选择 **"Full Access"**（或选择 **"Restricted Access"** 并勾选 **"Mail Send"**）
   - 点击 **"Create & View"**

4. **复制API Key**
   - ⚠️ **重要**：API Key只显示一次，请立即复制保存
   - 格式类似：`SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

### 步骤3：验证发件人邮箱（Sender Verification）

1. **进入Sender Verification**
   - 左侧菜单：**Settings** → **Sender Authentication**
   - 或访问：https://app.sendgrid.com/settings/sender_auth

2. **验证单个发件人（Single Sender Verification）**
   - 点击 **"Verify a Single Sender"**
   - 填写信息：
     - **From Email Address**: `johnny@sonkit.cn`（或您想使用的发件邮箱）
     - **From Name**: `MetalSeal Decoder`
     - **Reply To**: `johnny@sonkit.cn`
     - **Company Address**: 您的公司地址
   - 点击 **"Create"**
   - **检查邮箱**：SendGrid会发送验证邮件到 `johnny@sonkit.cn`
   - **点击邮件中的验证链接**完成验证

   ⚠️ **注意**：未验证的发件人只能发送到已验证的邮箱地址（用于测试）。

### 步骤4：在Vercel Dashboard配置环境变量

1. **访问Vercel Dashboard**
   ```
   https://vercel.com/thoughtcooks-projects/metalseal-pn-decoder/settings/environment-variables
   ```

2. **添加SendGrid环境变量**

   #### 变量1：SENDGRID_API_KEY
   - **Name**: `SENDGRID_API_KEY`
   - **Value**: `SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`（步骤2复制的API Key）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   #### 变量2：SENDGRID_FROM_EMAIL（可选）
   - **Name**: `SENDGRID_FROM_EMAIL`
   - **Value**: `johnny@sonkit.cn`（已验证的发件邮箱）
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

3. **（可选）删除旧的SMTP环境变量**
   - 如果之前配置了SMTP，可以删除：
     - `SMTP_HOST`
     - `SMTP_PORT`
     - `SMTP_USER`
     - `SMTP_PASS`

### 步骤5：重新部署

配置环境变量后，**必须重新部署**才能生效：

```bash
cd "/Users/johnny/CodePlay/PN decoder"
git add api/submit-inquiry.js SENDGRID_SETUP.md
git commit -m "Add SendGrid API support for reliable email delivery"
git push origin main
```

Vercel会自动检测到推送并重新部署。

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

查看函数日志确认邮件发送：

```bash
cd "/Users/johnny/CodePlay/PN decoder"
vercel logs --prod
```

应该看到：
```
Using SendGrid API to send emails
Email sent to owner via SendGrid
Confirmation email sent to user via SendGrid
```

### 方法3：查看SendGrid Dashboard

1. 访问：https://app.sendgrid.com/
2. 左侧菜单：**Activity**
3. 可以看到所有邮件发送记录和状态

---

## 🔄 从SMTP切换到SendGrid

如果您之前使用的是SMTP（Gmail），切换到SendGrid很简单：

1. **添加SendGrid环境变量**（步骤4）
2. **保留或删除SMTP环境变量**（代码会自动检测使用SendGrid API）
3. **重新部署**

代码会自动检测：
- 如果设置了 `SENDGRID_API_KEY`，使用SendGrid API
- 否则，使用SMTP配置

---

## 🐛 常见问题

### 问题1：API Key无效

**错误信息**：`SendGrid API error: 401`

**解决方案**：
- 检查API Key是否正确复制（没有多余空格）
- 确认API Key权限包含"Mail Send"
- 重新生成API Key

### 问题2：发件人未验证

**错误信息**：`SendGrid API error: 403`

**解决方案**：
- 完成Single Sender Verification（步骤3）
- 检查邮箱并点击验证链接
- 确保 `SENDGRID_FROM_EMAIL` 是已验证的邮箱

### 问题3：邮件进入垃圾箱

**解决方案**：
- 完成Domain Authentication（更高级的验证方式）
- 使用专业的发件人邮箱（避免使用免费邮箱）
- 确保邮件内容符合规范

### 问题4：免费额度用尽

**SendGrid免费计划限制**：
- 每天100封邮件
- 每月最多3,000封邮件

**解决方案**：
- 升级到付费计划（$19.95/月起）
- 或使用其他邮件服务（Mailgun、AWS SES等）

---

## 📊 SendGrid免费计划详情

| 功能 | 免费计划 |
|------|---------|
| 每天邮件数 | 100封 |
| 每月邮件数 | 3,000封 |
| API调用 | 无限制 |
| 支持 | 社区支持 |
| 价格 | 免费 |

**对于您的询价系统，每天100封邮件应该足够使用。**

---

## 🎯 快速配置清单

- [ ] 注册SendGrid账号
- [ ] 创建API Key并复制
- [ ] 验证发件人邮箱（johnny@sonkit.cn）
- [ ] 在Vercel Dashboard添加 `SENDGRID_API_KEY` 环境变量
- [ ] （可选）添加 `SENDGRID_FROM_EMAIL` 环境变量
- [ ] 重新部署项目
- [ ] 测试询价提交功能
- [ ] 验证邮件是否收到

---

## 📞 需要帮助？

如果遇到问题：
1. 查看Vercel函数日志：`vercel logs --prod`
2. 查看SendGrid Dashboard的Activity页面
3. 检查SendGrid文档：https://docs.sendgrid.com/
4. 联系支持：johnny@sonkit.cn

---

**配置完成后，您的邮件发送功能将更加稳定可靠！** 🎉




