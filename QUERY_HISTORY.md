# 📊 查询历史记录功能 / Query History Feature

## ✅ 功能概述

系统现在会自动记录每次PN解码查询，包括：
- 零件号（Part Number）
- 解码器类型（Parker 或 HTMS）
- 使用的语言
- 解码结果数据（JSON格式）
- 访问IP地址和User Agent
- 查询时间戳

---

## 🗄️ 数据库结构

### 表名：`decoder_queries`

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `id` | BIGSERIAL | 主键，自增ID |
| `part_number` | TEXT | 零件号（大写，去除空格） |
| `decoder_type` | TEXT | 解码器类型：'parker' / 'htms' / 'technetics' / 'garlock' / 'trelleborg' |
| `language` | TEXT | 使用的语言（默认：'en'） |
| `ip_address` | INET | 访问者IP地址 |
| `user_agent` | TEXT | 浏览器User Agent |
| `decoded_data` | JSONB | 解码结果数据（JSON格式） |
| `created_at` | TIMESTAMPTZ | 创建时间（自动） |

### 索引

- `idx_decoder_queries_part_number` - 按零件号查询
- `idx_decoder_queries_decoder_type` - 按解码器类型查询
- `idx_decoder_queries_created_at` - 按时间排序（降序）

---

## 📡 API端点

### POST `/api/save-query.js`

保存查询记录到数据库。

**请求体：**
```json
{
  "part_number": "EOI-002500-05-01-1-CPC",
  "decoder_type": "parker",
  "language": "en",
  "decoded_data": {
    "seal_category": "O-Ring",
    "seal_type": "EOI",
    "diameter_mm": "63.50",
    "diameter_in": "2.500",
    ...
  }
}
```

**响应：**
```json
{
  "success": true,
  "message": "Query logged successfully",
  "query_id": 123
}
```

**特点：**
- 静默失败：如果保存失败，不会影响用户体验
- 异步执行：在后台保存，不阻塞解码流程
- CORS支持：允许跨域请求

---

## 🔍 查看查询历史

### 方式1：Supabase Dashboard

1. 访问：https://supabase.com/dashboard/project/kjykztufxokekrmxxoia
2. 进入 **Table Editor**
3. 选择表：`decoder_queries`
4. 查看所有查询记录

### 方式2：SQL查询

在Supabase SQL Editor中执行：

```sql
-- 查看最近的100条查询
SELECT * FROM decoder_queries 
ORDER BY created_at DESC 
LIMIT 100;

-- 按零件号统计查询次数
SELECT part_number, COUNT(*) as query_count
FROM decoder_queries
GROUP BY part_number
ORDER BY query_count DESC
LIMIT 20;

-- 按解码器类型统计
SELECT decoder_type, COUNT(*) as count
FROM decoder_queries
GROUP BY decoder_type;

-- 按日期统计查询量
SELECT DATE(created_at) as date, COUNT(*) as count
FROM decoder_queries
GROUP BY DATE(created_at)
ORDER BY date DESC
LIMIT 30;

-- 查看特定零件号的查询历史
SELECT * FROM decoder_queries
WHERE part_number = 'EOI-002500-05-01-1-CPC'
ORDER BY created_at DESC;
```

---

## 📊 数据分析示例

### 最常查询的零件号

```sql
SELECT 
    part_number,
    decoder_type,
    COUNT(*) as query_count,
    MAX(created_at) as last_queried
FROM decoder_queries
GROUP BY part_number, decoder_type
ORDER BY query_count DESC
LIMIT 20;
```

### 每日查询统计

```sql
SELECT 
    DATE(created_at) as date,
    decoder_type,
    COUNT(*) as queries,
    COUNT(DISTINCT part_number) as unique_parts,
    COUNT(DISTINCT ip_address) as unique_visitors
FROM decoder_queries
GROUP BY DATE(created_at), decoder_type
ORDER BY date DESC;
```

### 语言使用统计

```sql
SELECT 
    language,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM decoder_queries
GROUP BY language
ORDER BY count DESC;
```

---

## 🔒 安全设置

### Row Level Security (RLS)

- ✅ **已启用**：表已启用RLS
- ✅ **插入策略**：允许匿名用户插入（用于记录查询）
- ✅ **读取策略**：仅服务角色可以读取（保护用户隐私）

### 隐私保护

- IP地址和User Agent仅用于统计分析
- 不存储个人身份信息
- 解码数据不包含敏感信息

---

## 🚀 使用方式

### 自动记录

查询记录是**自动**的，无需任何配置：

1. 用户在页面输入零件号
2. 点击"Decode Now"按钮
3. 解码成功后，系统自动保存查询记录
4. 保存过程在后台异步执行，不影响用户体验

### 前端代码

查询保存功能已集成到：
- `parker.html` - Parker解码器
- `htms.html` - HTMS解码器
- `technetics.html` - Technetics解码器
- `garlock.html` - Garlock解码器
- `trelleborg.html` - Trelleborg Wills Rings® 解码器

保存函数：`saveQueryToDatabase(partNumber, decoderType, decodedData)`（经 `js/decode-counter.js` 统一计数）

### 全局解码计数器

各解码页通过 `GET /api/save-query.js?brand=<slug>` 读取 `decoder_queries` 聚合计数（RPC：`get_decode_count`）。  
一次性 SQL 见 `supabase/migrations/001_get_decode_count.sql`。

---

## 📈 数据用途

查询历史数据可用于：

1. **产品分析**
   - 哪些零件号最常被查询？
   - 用户最关注哪些规格？

2. **使用统计**
   - 每日/每周/每月的查询量
   - Parker vs HTMS的使用比例
   - 不同语言的使用情况

3. **性能优化**
   - 识别热门零件号
   - 优化解码算法
   - 改进用户体验

4. **业务洞察**
   - 了解客户需求
   - 识别潜在商机
   - 优化产品推荐

---

## 🛠️ 维护建议

### 定期清理

如果数据量很大，可以定期清理旧数据：

```sql
-- 删除30天前的查询记录
DELETE FROM decoder_queries
WHERE created_at < NOW() - INTERVAL '30 days';
```

### 数据备份

建议定期导出重要数据：

```sql
-- 导出查询统计
COPY (
    SELECT 
        part_number,
        decoder_type,
        COUNT(*) as query_count,
        MAX(created_at) as last_queried
    FROM decoder_queries
    GROUP BY part_number, decoder_type
    ORDER BY query_count DESC
) TO '/tmp/query_stats.csv' WITH CSV HEADER;
```

---

## 📞 技术支持

如有问题，请联系：johnny@sonkit.cn

---

**查询历史功能已启用，所有解码查询都会自动记录！** 🎉




