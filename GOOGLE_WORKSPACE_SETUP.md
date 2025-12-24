# 🔐 Google Workspace 邮箱配置指南

## ⚠️ 重要提示

如果您看到错误：`534-5.7.9 Application-specific password required`，说明您的邮箱使用的是 **Google Workspace**（即使域名不是 gmail.com），需要生成**应用专用密码**。

---

## 📋 快速解决方案

### 步骤1：确认邮箱类型

检查您的邮箱：
- 登录页面是否是 Google 登录页面？
- SMTP 服务器是否是 `smtp.gmail.com`？

如果是，您使用的是 **Google Workspace**，需要应用专用密码。

### 步骤2：启用两步验证

1. **访问 Google 账号安全设置**
   ```
   https://myaccount.google.com/security
   ```

2. **找到"两步验证"部分**
   - 如果显示"已开启"，跳到步骤3
   - 如果显示"开始使用"，点击并完成设置

3. **完成两步验证设置**
   - 选择验证方式（手机短信、Google Authenticator等）
   - 按照提示完成设置

### 步骤3：生成应用专用密码

1. **访问应用专用密码页面**
   ```
   https://myaccount.google.com/apppasswords
   ```
   
   如果无法直接访问：
   - 先访问：https://myaccount.google.com/security
   - 找到 **"两步验证"** → 点击 **"应用专用密码"**

2. **选择应用和设备**
   - **选择应用**：下拉菜单选择 **"邮件"**
   - **选择设备**：下拉菜单选择 **"其他（自定义名称）"**
   - **输入名称**：`MetalSeal Decoder`
   - 点击 **"生成"**

3. **复制应用专用密码**
   - 会显示一个16位密码，格式类似：`abcd efgh ijkl mnop`
   - ⚠️ **重要**：这个密码只显示一次，请立即复制保存
   - **使用时要去掉空格**：`abcdefghijklmnop`

### 步骤4：配置 Vercel 环境变量

访问：https://vercel.com/thoughtcooks-projects/metalseal-pn-decoder/settings/environment-variables

#### 更新环境变量：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `SMTP_HOST` | `smtp.gmail.com` | Google Workspace SMTP服务器 |
| `SMTP_PORT` | `465` 或 `587` | SSL(465) 或 TLS(587) |
| `SMTP_USER` | `your-email@company.com` | 您的完整邮箱地址 |
| `SMTP_PASS` | `abcdefghijklmnop` | **应用专用密码**（16位，去掉空格）|

⚠️ **重要**：
- `SMTP_PASS` 必须使用应用专用密码，不能使用普通密码
- 应用专用密码要去掉空格
- 每个变量都要勾选 Production、Preview、Development

### 步骤5：重新部署

更新环境变量后，必须重新部署：

```bash
cd "/Users/johnny/CodePlay/PN decoder"
git push origin main
```

或者通过 Vercel Dashboard：
- 进入 **Deployments** 标签
- 找到最新部署
- 点击右侧 `...` → **Redeploy**

---

## ✅ 验证配置

### 测试邮件发送

1. 访问：https://www.metalseal-pn-decoder.com/parker.html
2. 解码一个零件号
3. 点击"发送询价"
4. 填写表单并提交
5. 检查邮箱：
   - ✅ 您的邮箱应该收到询价通知
   - ✅ 用户邮箱应该收到确认邮件

### 查看日志

如果仍有问题，查看 Vercel 函数日志：

```bash
vercel logs --prod
```

应该看到：
```
Connecting to SMTP server: smtp.gmail.com:465 (SSL)
Email sent to owner successfully via SMTP
```

不应该再看到 `534-5.7.9 Application-specific password required` 错误。

---

## 🐛 常见问题

### Q1: 找不到"应用专用密码"选项？

**原因**：未启用两步验证

**解决方案**：
1. 先访问：https://myaccount.google.com/security
2. 启用两步验证
3. 然后再访问应用专用密码页面

### Q2: 应用专用密码无效？

**检查清单：**
- [ ] 密码是否正确复制（没有多余空格）？
- [ ] 是否使用了应用专用密码（不是普通密码）？
- [ ] 环境变量是否已更新？
- [ ] 是否已重新部署？

### Q3: 仍然提示需要应用专用密码？

**可能原因：**
- 环境变量未正确更新
- 未重新部署
- 使用了错误的密码

**解决方案：**
1. 在 Vercel Dashboard 检查环境变量
2. 确认 `SMTP_PASS` 是应用专用密码（16位，无空格）
3. 重新部署项目
4. 查看日志确认配置

### Q4: 公司邮箱不是 Google Workspace？

如果您的公司邮箱**不是** Google Workspace（例如使用 Exchange、Zimbra 等），那么：
- 不需要应用专用密码
- 使用普通邮箱密码即可
- SMTP 服务器地址可能是 `smtp.chengmail.cn` 或其他地址

---

## 📞 需要帮助？

如果遇到问题：
1. 查看 Vercel 函数日志：`vercel logs --prod`
2. 检查环境变量配置
3. 确认是否使用 Google Workspace
4. 联系支持：johnny@sonkit.cn

---

**配置完成后，邮件发送功能应该可以正常工作了！** 🎉




