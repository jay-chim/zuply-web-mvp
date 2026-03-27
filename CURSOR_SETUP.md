# Zuply — Cursor 銜接開發指南

## 快速開始

### 1. Clone 並安裝

```bash
git clone git@github.com:jay-chim/zuply-web-mvp.git
cd zuply-web-mvp
npm install
```

### 2. 初始化資料庫

```bash
npx drizzle-kit push
```

### 3. 啟動開發伺服器

```bash
npm run dev
```

瀏覽器訪問 `http://localhost:5000`

---

## Perplexity MCP 整合設置

在 Cursor Settings → MCP 中加入 Perplexity 搜尋功能，讓 Cursor Agent 能即時查詢最新 SDK 文檔。

### 配置方式

打開 `~/.cursor/mcp.json`，加入：

```json
{
  "mcpServers": {
    "perplexity": {
      "command": "npx",
      "args": ["-y", "@anthropic/perplexity-mcp"],
      "env": {
        "PERPLEXITY_API_KEY": "你的 Perplexity API Key"
      }
    }
  }
}
```

> Perplexity API Key 從 https://www.perplexity.ai/settings/api 取得（Max 訂閱自帶額度）

### 使用場景

在 Cursor 中可以這樣利用 Perplexity MCP：
- `@perplexity Stripe Node.js SDK 最新版 checkout session 建立方式`
- `@perplexity Drizzle ORM 如何做 migration`
- `@perplexity Expo Router v4 tab layout 設定`

---

## 三層工作流角色定位

| 層次 | 工具 | 角色 | 使用時機 |
|------|------|------|----------|
| 規劃層 | Perplexity Computer | 技術選型、架構設計、競品調研、合規分析 | 新功能研究、PDPO 合規、API 方案評估 |
| 開發層 | Cursor + Perplexity MCP | 日常編碼、Debug、重構、程式碼審查 | 所有日常開發工作 |
| 加速層 | OpenAI Codex | 多 Agent 並行、批量模組搭建 | 同時搭建多個獨立模組 |

---

## 推薦的 Cursor 開發任務

以下是 Cursor Agent 接手後的優先開發項目：

### Phase 1：核心功能加固

```
# 在 Cursor 中向 Agent 提出的 prompt 範例：

1. "為 /api/auth 路由加入 JWT 身份驗證，使用 jose 庫。
   - 登入成功後返回 JWT token
   - 所有 /api/questionnaire、/api/orders 路由需驗證 token
   - Admin 路由額外驗證 role === 'ADMIN'"

2. "將 Stripe 支付整合到購物車頁面：
   - 後端建立 Stripe Checkout Session（/api/checkout/create-session）
   - 前端調用 @stripe/stripe-js 跳轉到 Stripe hosted checkout
   - 新增 webhook 端點處理 checkout.session.completed 事件
   - 業務規則：支付成功後訂單狀態改為 PENDING_REVIEW"

3. "實作體檢報告 AI 解析功能：
   - 前端用 multer 處理檔案上傳（限 PDF/JPG/PNG，最大 10MB）
   - 後端呼叫 OpenAI GPT-4 Vision API 解析健康報告
   - 萃取數值：血壓、血糖、膽固醇、BMI、肝功能指標
   - 結果存入 health_reports.parsedData"
```

### Phase 2：用戶體驗優化

```
4. "加入電子郵件通知系統：
   - 使用 Resend 或 SendGrid API
   - 觸發時機：註冊歡迎信、訂單確認、審核通過/拒絕、出貨通知
   - HTML 模板使用 react-email 設計"

5. "建立用戶個人中心頁面（/profile）：
   - 歷史訂單列表
   - 歷史配方查看
   - 個人資料編輯
   - 自動續訂管理"
```

### Phase 3：安全與合規

```
6. "實作香港 PDPO 個人資料保護合規：
   - 用戶註冊時的隱私聲明同意
   - 資料存取請求功能（SAR）
   - 資料刪除請求功能
   - 健康資料加密存儲"
```

---

## 環境變數（Production 需要）

在專案根目錄建立 `.env`：

```env
# 資料庫
DATABASE_URL=./data.db

# 身份驗證
JWT_SECRET=your-jwt-secret-here

# Stripe（Phase 1 整合時需要）
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# OpenAI（報告解析時需要）
OPENAI_API_KEY=sk-...

# Email（Phase 2 整合時需要）
RESEND_API_KEY=re_...

# 前端用（需 VITE_ 前綴）
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

---

## 專案結構速查

```
zuply-web-mvp/
├── shared/
│   └── schema.ts          ← 資料模型（Drizzle tables + Zod schemas）
├── server/
│   ├── routes.ts          ← API 端點（registerRoutes 函數）
│   ├── storage.ts         ← 資料庫操作層（IStorage 介面）
│   └── index.ts           ← Express 伺服器入口
├── client/
│   └── src/
│       ├── App.tsx        ← 路由配置 + AuthContext
│       ├── index.css      ← Tailwind 配色 + CSS 變數
│       ├── pages/         ← 頁面組件
│       │   ├── landing.tsx
│       │   ├── questionnaire.tsx
│       │   ├── report-upload.tsx
│       │   ├── formula-result.tsx
│       │   ├── cart.tsx
│       │   ├── order-status.tsx
│       │   └── pharmacist-dashboard.tsx
│       └── lib/
│           └── queryClient.ts  ← API request 封裝
├── .cursorrules           ← Cursor AI 規則（自動載入）
├── CURSOR_SETUP.md        ← 本文件
├── drizzle.config.ts      ← Drizzle 設定
└── package.json
```

---

## 常用命令

```bash
npm run dev          # 啟動開發伺服器（前後端一起）
npm run build        # 建構生產版本
npx drizzle-kit push # 推送 schema 到資料庫
npx drizzle-kit generate  # 生成 migration 檔案
```
