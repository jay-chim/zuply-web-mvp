# Zuply 臻沛 — 開發指南

> **Zuply Health Limited 臻沛**｜香港 AI 個人化營養補充品平台  
> 本文件為開發者參考手冊，適用於使用 Cursor AI 及 Replit 繼續開發 Zuply 平台。

---

## 目錄

1. [項目概覽](#1-項目概覽)
2. [業務規則引擎](#2-業務規則引擎)
3. [資料庫 Schema](#3-資料庫-schema)
4. [API 端點文檔](#4-api-端點文檔)
5. [前端頁面結構](#5-前端頁面結構)
6. [AI 工具使用指南（Cursor / Replit）](#6-ai-工具使用指南cursor--replit)
7. [下一步開發路線圖](#7-下一步開發路線圖)

---

## 1. 項目概覽

### 公司資訊

| 項目 | 內容 |
|------|------|
| 公司名稱 | Zuply Health Limited 臻沛 |
| 註冊地點 | 香港 |
| 創辦人 | Jay |
| 種子資金 | HK$1,500,000 |
| 品牌定位 | 日本製造（Made in Japan） |
| 初始市場切入點 | GLP-1 伴侶營養（GLP-1 Companion Nutrition） |

### 產品核心概念

Zuply 是一個 AI 驅動的個人化營養補充品平台。用戶透過填寫健康問卷或上傳健康報告，由系統 AI 引擎分析後生成專屬配方，按需包裝成每日劑量包，並由註冊藥劑師審核後出貨。

主要差異化：
- **日本製造**：所有補充品原料及生產均在日本完成，強調品質與信任
- **GLP-1 伴侶營養**：針對正在使用 GLP-1 受體激動劑（如 Ozempic、Wegovy）的用戶，提供針對性營養補充方案，彌補因食慾抑制導致的營養缺口
- **AI 個人化**：基於用戶健康數據生成專屬配方，非一刀切的通用方案
- **藥劑師審核**：所有配方在出貨前經由註冊藥劑師靜默審核，保障安全

### 技術棧

#### Web MVP

```
前端：Vite + React + Tailwind CSS + shadcn/ui
後端：Express.js (Node.js)
ORM：Drizzle ORM
資料庫：SQLite
語言：TypeScript (全端)
```

#### 行動應用

```
框架：React Native (Expo)
狀態管理：待定
導航：React Navigation (Expo Router)
```

### 專案目錄結構（Web MVP）

```
zuply/
├── client/                  # 前端 React 應用
│   ├── src/
│   │   ├── components/      # 可重用 UI 元件
│   │   ├── pages/           # 頁面元件
│   │   ├── hooks/           # 自訂 React Hooks
│   │   ├── lib/             # 工具函式、API 客戶端
│   │   └── App.tsx          # 應用入口
│   └── index.html
├── server/                  # 後端 Express 應用
│   ├── routes.ts            # API 路由定義
│   ├── storage.ts           # 資料存取層
│   └── index.ts             # 伺服器入口
├── shared/                  # 前後端共享
│   └── schema.ts            # Drizzle schema + Zod 驗證
├── drizzle.config.ts        # Drizzle 設定
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.ts
```

---

## 2. 業務規則引擎

### 2.1 定價階層

每顆補充品根據其成分等級分為四個定價階層：

| 階層 | 英文名稱 | 每粒價格 (HKD) | 說明 |
|------|----------|----------------|------|
| 基礎 | Basic | $1.2 | 基礎維生素、礦物質 |
| 進階 | Advanced | $1.8 | 高品質原料、較高劑量 |
| 精選 | Premium | $4.0 | 專利成分、高純度萃取 |
| 旗艦 | Flagship | $5.8 | 頂級原料、臨床劑量 |

### 2.2 附加費用

| 費用項目 | 金額 (HKD) | 計費方式 |
|----------|-----------|---------|
| AI 配方費 | $3.0 | 每日 |
| 包裝費 | $1.0 | 每日 |

### 2.3 忠誠度折扣

| 訂購時長 | 折扣比例 |
|----------|---------|
| 1 個月 | 0%（無折扣） |
| 2 個月 | 10% |
| 3 個月 | 15% |

### 2.4 包裝規則

| 條件 | 包裝方式 | 說明 |
|------|---------|------|
| 每日 ≤ 6 粒 | 單包（Single Pack） | 所有拮抗規則豁免，全部放入同一包 |
| 每日 ≥ 7 粒 | 雙包（AM/PM Double Pack） | 智能水溶性/脂溶性分配 |
| 最大限制 | 每日上限 12 粒 | 系統硬限制 |

**雙包分配邏輯：**

```typescript
// AM Pack（早晨包）: 水溶性為主 + 需空腹服用的補充品
// PM Pack（晚間包）: 脂溶性為主 + 助眠相關補充品

interface PackDistribution {
  amPack: SupplementItem[];  // 早晨服用
  pmPack: SupplementItem[];  // 晚間服用
}

function distributeToAmPm(items: SupplementItem[]): PackDistribution {
  const amPack: SupplementItem[] = [];
  const pmPack: SupplementItem[] = [];

  for (const item of items) {
    if (item.timing === 'morning' || item.solubility === 'water') {
      amPack.push(item);
    } else if (item.timing === 'evening' || item.solubility === 'fat') {
      pmPack.push(item);
    } else {
      // 平衡分配
      if (amPack.length <= pmPack.length) {
        amPack.push(item);
      } else {
        pmPack.push(item);
      }
    }
  }

  return { amPack, pmPack };
}
```

### 2.5 配方生成邏輯

配方生成引擎採用**規則驅動匹配**（Rule-Based Engine），根據以下輸入生成個人化配方：

**輸入資料：**
- 健康目標（Health Goals）：如免疫力、能量、睡眠、消化、皮膚等
- 生活方式（Lifestyle）：運動頻率、飲食習慣、壓力水平
- GLP-1 使用狀態（GLP-1 Status）：是否正在使用 GLP-1 藥物、使用時長

**匹配流程：**

```typescript
interface FormulaInput {
  healthGoals: string[];
  lifestyle: {
    exerciseFrequency: string;
    dietType: string;
    stressLevel: string;
    sleepQuality: string;
  };
  glp1Status: {
    isUsing: boolean;
    medication?: string;
    duration?: string;
  };
}

function generateFormula(input: FormulaInput): FormulaResult {
  let supplements: SupplementItem[] = [];

  // 步驟 1：根據健康目標匹配基礎補充品
  for (const goal of input.healthGoals) {
    const matched = matchSupplementsByGoal(goal);
    supplements.push(...matched);
  }

  // 步驟 2：根據生活方式調整
  supplements = adjustForLifestyle(supplements, input.lifestyle);

  // 步驟 3：GLP-1 專屬營養補充
  if (input.glp1Status.isUsing) {
    const glp1Supplements = getGlp1CompanionSupplements(input.glp1Status);
    supplements.push(...glp1Supplements);
  }

  // 步驟 4：去重與衝突檢測
  supplements = deduplicateAndResolveConflicts(supplements);

  // 步驟 5：應用拮抗規則
  const warnings = checkAntagonistRules(supplements);

  // 步驟 6：限制每日上限 12 粒
  supplements = enforceMaxPills(supplements, 12);

  // 步驟 7：決定包裝方式
  const packType = supplements.length <= 6 ? 'single' : 'double';

  return {
    items: supplements,
    packType,
    totalPills: supplements.length,
    warnings,
    ...(packType === 'double' ? distributeToAmPm(supplements) : {}),
  };
}
```

### 2.6 拮抗規則（Antagonist Rules）

某些營養素之間存在吸收拮抗作用，需分開服用：

| 拮抗組合 | 原因 | 處理方式 |
|----------|------|---------|
| 鋅 (Zinc) vs 鎂 (Magnesium) | 競爭相同吸收通道 | 分配至不同包（AM/PM） |
| 鋅 (Zinc) vs 鈣 (Calcium) | 鈣抑制鋅吸收 | 分配至不同包（AM/PM） |

**重要例外：** 當每日總藥丸數 ≤ 6 時（單包模式），所有拮抗規則豁免。這是因為單包的便利性優先於理論上的吸收效率差異。

```typescript
interface AntagonistRule {
  supplement1: string;
  supplement2: string;
  reason: string;
}

const ANTAGONIST_RULES: AntagonistRule[] = [
  {
    supplement1: 'zinc',
    supplement2: 'magnesium',
    reason: '競爭相同吸收通道，建議分開服用',
  },
  {
    supplement1: 'zinc',
    supplement2: 'calcium',
    reason: '鈣會抑制鋅的吸收效率',
  },
];

function checkAntagonistRules(items: SupplementItem[]): string[] {
  const warnings: string[] = [];
  // 只在雙包模式下（≥7 粒）檢查拮抗規則
  if (items.length <= 6) return warnings;

  for (const rule of ANTAGONIST_RULES) {
    const has1 = items.some(i => i.supplementId === rule.supplement1);
    const has2 = items.some(i => i.supplementId === rule.supplement2);
    if (has1 && has2) {
      warnings.push(rule.reason);
    }
  }
  return warnings;
}
```

### 2.7 藥劑師審核流程

```
用戶下單 → 付款完成 → 【藥劑師審核】→ 出貨
                         ↑
                    對用戶靜默（Silent）
                    用戶不會看到此步驟
```

- **觸發時機**：付款完成後（post-payment）
- **完成於**：出貨前（pre-shipping）
- **用戶感知**：靜默操作，用戶不會看到審核步驟
- **審核內容**：藥劑師檢視配方合理性、藥物交互風險、劑量安全性
- **審核結果**：通過（approve）→ 出貨；拒絕（reject）→ 退款並通知用戶

### 2.8 價格計算公式

```typescript
interface PricingCalculation {
  pillsCost: number;      // Σ (每粒價格 × 數量) × 天數
  aiFee: number;          // $3 × 天數
  packagingFee: number;   // $1 × 天數
  subtotal: number;       // pillsCost + aiFee + packagingFee
  discount: number;       // subtotal × 折扣比例
  total: number;          // subtotal - discount
}

function calculatePricing(
  items: FormulaItem[],
  months: number
): PricingCalculation {
  const days = months * 30;
  const discountRate = months === 3 ? 0.15 : months === 2 ? 0.10 : 0;

  const dailyPillsCost = items.reduce((sum, item) => {
    return sum + item.tierPrice * item.quantity;
  }, 0);

  const pillsCost = dailyPillsCost * days;
  const aiFee = 3 * days;
  const packagingFee = 1 * days;
  const subtotal = pillsCost + aiFee + packagingFee;
  const discount = subtotal * discountRate;
  const total = subtotal - discount;

  return { pillsCost, aiFee, packagingFee, subtotal, discount, total };
}
```

---

## 3. 資料庫 Schema

以下為 Drizzle ORM 定義的資料庫 Schema（SQLite）：

### 3.1 Users 用戶表

```typescript
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  password: text('password').notNull(),  // bcrypt hashed
  role: text('role', { enum: ['user', 'pharmacist', 'admin'] })
    .notNull()
    .default('user'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});
```

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | INTEGER | 主鍵，自動遞增 |
| `email` | TEXT | 電子郵件，唯一 |
| `name` | TEXT | 用戶姓名 |
| `password` | TEXT | 密碼（bcrypt 雜湊） |
| `role` | TEXT | 角色：`user`、`pharmacist`、`admin` |
| `createdAt` | INTEGER | 建立時間戳 |

### 3.2 Health Reports 健康報告表

```typescript
export const healthReports = sqliteTable('health_reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  source: text('source', { enum: ['questionnaire', 'upload'] }).notNull(),
  questionnaireData: text('questionnaire_data', { mode: 'json' }),
  parsedData: text('parsed_data', { mode: 'json' }),
  status: text('status', {
    enum: ['pending', 'parsed', 'failed'],
  })
    .notNull()
    .default('pending'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});
```

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | INTEGER | 主鍵 |
| `userId` | INTEGER | 外鍵關聯 `users.id` |
| `source` | TEXT | 來源：`questionnaire`（問卷）或 `upload`（上傳） |
| `questionnaireData` | TEXT (JSON) | 問卷原始回答（JSON 格式） |
| `parsedData` | TEXT (JSON) | 解析後的健康數據（JSON 格式） |
| `status` | TEXT | 狀態：`pending`、`parsed`、`failed` |
| `createdAt` | INTEGER | 建立時間戳 |

### 3.3 Supplements 補充品表

```typescript
export const supplements = sqliteTable('supplements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  nameZh: text('name_zh').notNull(),
  category: text('category').notNull(),
  solubility: text('solubility', {
    enum: ['water', 'fat'],
  }).notNull(),
  timing: text('timing', {
    enum: ['morning', 'evening', 'any'],
  }).notNull(),
  tierPrice: text('tier_price', { mode: 'json' }).notNull(),
  // JSON: { basic: 1.2, advanced: 1.8, premium: 4.0, flagship: 5.8 }
  defaultTier: text('default_tier', {
    enum: ['basic', 'advanced', 'premium', 'flagship'],
  }).notNull(),
  antagonists: text('antagonists', { mode: 'json' }),
  // JSON: ["magnesium", "calcium"] (for zinc)
  description: text('description'),
  descriptionZh: text('description_zh'),
});
```

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | INTEGER | 主鍵 |
| `name` | TEXT | 英文名稱 |
| `nameZh` | TEXT | 繁體中文名稱 |
| `category` | TEXT | 分類（維生素、礦物質、草本等） |
| `solubility` | TEXT | 溶解性：`water`（水溶性）、`fat`（脂溶性） |
| `timing` | TEXT | 建議服用時間：`morning`、`evening`、`any` |
| `tierPrice` | TEXT (JSON) | 各階層價格 JSON |
| `defaultTier` | TEXT | 預設定價階層 |
| `antagonists` | TEXT (JSON) | 拮抗補充品 ID 列表 |

### 3.4 Formulas 配方表

```typescript
export const formulas = sqliteTable('formulas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  reportId: integer('report_id')
    .notNull()
    .references(() => healthReports.id),
  items: text('items', { mode: 'json' }).notNull(),
  // JSON: [{ supplementId, name, nameZh, tier, tierPrice, quantity, solubility, timing }]
  packType: text('pack_type', {
    enum: ['single', 'double'],
  }).notNull(),
  totalPills: integer('total_pills').notNull(),
  amPack: text('am_pack', { mode: 'json' }),
  // JSON: [{ supplementId, name, quantity }] — 僅雙包時有值
  pmPack: text('pm_pack', { mode: 'json' }),
  // JSON: [{ supplementId, name, quantity }] — 僅雙包時有值
  warnings: text('warnings', { mode: 'json' }),
  // JSON: ["鋅與鎂已分配至不同時段"]
  disclaimer: text('disclaimer'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});
```

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | INTEGER | 主鍵 |
| `userId` | INTEGER | 外鍵關聯 `users.id` |
| `reportId` | INTEGER | 外鍵關聯 `health_reports.id` |
| `items` | TEXT (JSON) | 配方內所有補充品項目 |
| `packType` | TEXT | 包裝類型：`single` 或 `double` |
| `totalPills` | INTEGER | 每日總藥丸數 |
| `amPack` | TEXT (JSON) | 早晨包內容（雙包時） |
| `pmPack` | TEXT (JSON) | 晚間包內容（雙包時） |
| `warnings` | TEXT (JSON) | 警告訊息列表 |
| `disclaimer` | TEXT | 免責聲明 |
| `createdAt` | INTEGER | 建立時間戳 |

### 3.5 Orders 訂單表

```typescript
export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  formulaId: integer('formula_id')
    .notNull()
    .references(() => formulas.id),
  status: text('status', {
    enum: [
      'pending_payment',
      'paid',
      'pharmacist_review',
      'approved',
      'rejected',
      'shipping',
      'delivered',
    ],
  })
    .notNull()
    .default('pending_payment'),
  months: integer('months').notNull(),

  // 價格欄位
  pillsCost: text('pills_cost').notNull(),       // 補充品總費用
  aiFee: text('ai_fee').notNull(),               // AI 配方費
  packagingFee: text('packaging_fee').notNull(),  // 包裝費
  subtotal: text('subtotal').notNull(),           // 小計
  discount: text('discount').notNull(),           // 折扣金額
  total: text('total').notNull(),                 // 總計

  pharmacistNote: text('pharmacist_note'),        // 藥劑師備註
  pharmacistId: integer('pharmacist_id')
    .references(() => users.id),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),

  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});
```

| 欄位 | 類型 | 說明 |
|------|------|------|
| `id` | INTEGER | 主鍵 |
| `userId` | INTEGER | 外鍵關聯 `users.id` |
| `formulaId` | INTEGER | 外鍵關聯 `formulas.id` |
| `status` | TEXT | 訂單狀態（見下方狀態機） |
| `months` | INTEGER | 訂購月數（1/2/3） |
| `pillsCost` | TEXT | 補充品費用 |
| `aiFee` | TEXT | AI 費用 |
| `packagingFee` | TEXT | 包裝費 |
| `subtotal` | TEXT | 小計 |
| `discount` | TEXT | 折扣 |
| `total` | TEXT | 總計 |
| `pharmacistNote` | TEXT | 藥劑師審核備註 |
| `pharmacistId` | INTEGER | 審核藥劑師 ID |
| `reviewedAt` | INTEGER | 審核時間戳 |

**訂單狀態機：**

```
pending_payment → paid → pharmacist_review → approved → shipping → delivered
                                           → rejected（退款）
```

### 3.6 ER 圖（文字版）

```
Users (1) ──── (N) Health Reports
Users (1) ──── (N) Formulas
Users (1) ──── (N) Orders
Health Reports (1) ──── (N) Formulas
Formulas (1) ──── (N) Orders
Users (pharmacist) (1) ──── (N) Orders (reviewer)
```

---

## 4. API 端點文檔

### 4.1 認證 API

#### `POST /api/auth/register`

註冊新用戶。

**請求體：**

```json
{
  "email": "user@example.com",
  "name": "張三",
  "password": "securePassword123"
}
```

**回應（201）：**

```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "張三",
  "role": "user",
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**錯誤：**

| 狀態碼 | 說明 |
|--------|------|
| 400 | 驗證失敗（缺少必填欄位、密碼太短等） |
| 409 | 電子郵件已註冊 |

---

#### `POST /api/auth/login`

用戶登入。

**請求體：**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**回應（200）：**

```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "張三",
  "role": "user",
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**錯誤：**

| 狀態碼 | 說明 |
|--------|------|
| 401 | 電子郵件或密碼錯誤 |

---

### 4.2 問卷 API

#### `POST /api/questionnaire/submit`

提交健康問卷。

**請求體（Schema 驗證）：**

```json
{
  "userId": 1,
  "answers": {
    "step1_basicInfo": {
      "age": 35,
      "gender": "male",
      "height": 175,
      "weight": 80
    },
    "step2_healthGoals": {
      "goals": ["energy", "immunity", "gut_health"],
      "priority": "energy"
    },
    "step3_lifestyle": {
      "exerciseFrequency": "3-4_times_week",
      "dietType": "balanced",
      "stressLevel": "moderate",
      "sleepQuality": "fair",
      "smokingStatus": "never",
      "alcoholFrequency": "occasional"
    },
    "step4_medical": {
      "currentMedications": [],
      "allergies": ["shellfish"],
      "existingConditions": []
    },
    "step5_glp1": {
      "isUsing": true,
      "medication": "ozempic",
      "duration": "3_months",
      "sideEffects": ["nausea", "reduced_appetite"]
    }
  }
}
```

**問卷 Schema 驗證（Zod）：**

```typescript
import { z } from 'zod';

export const questionnaireSchema = z.object({
  userId: z.number(),
  answers: z.object({
    step1_basicInfo: z.object({
      age: z.number().min(18).max(100),
      gender: z.enum(['male', 'female', 'other']),
      height: z.number().min(100).max(250),  // cm
      weight: z.number().min(30).max(300),   // kg
    }),
    step2_healthGoals: z.object({
      goals: z.array(z.enum([
        'energy', 'immunity', 'gut_health', 'sleep',
        'skin', 'hair', 'joints', 'heart', 'brain',
        'stress', 'weight_management', 'muscle',
      ])).min(1).max(5),
      priority: z.string(),
    }),
    step3_lifestyle: z.object({
      exerciseFrequency: z.enum([
        'sedentary', '1-2_times_week', '3-4_times_week', '5+_times_week',
      ]),
      dietType: z.enum([
        'balanced', 'vegetarian', 'vegan', 'keto', 'paleo', 'other',
      ]),
      stressLevel: z.enum(['low', 'moderate', 'high', 'very_high']),
      sleepQuality: z.enum(['good', 'fair', 'poor']),
      smokingStatus: z.enum(['never', 'former', 'current']),
      alcoholFrequency: z.enum([
        'never', 'occasional', 'moderate', 'frequent',
      ]),
    }),
    step4_medical: z.object({
      currentMedications: z.array(z.string()),
      allergies: z.array(z.string()),
      existingConditions: z.array(z.string()),
    }),
    step5_glp1: z.object({
      isUsing: z.boolean(),
      medication: z.string().optional(),
      duration: z.string().optional(),
      sideEffects: z.array(z.string()).optional(),
    }),
  }),
});
```

**回應（201）：**

```json
{
  "reportId": 1,
  "status": "parsed",
  "message": "問卷已提交，健康報告已生成"
}
```

---

### 4.3 報告 API

#### `POST /api/reports/upload`

上傳健康報告檔案（PDF/圖片）。

**請求：** `multipart/form-data`

| 欄位 | 類型 | 說明 |
|------|------|------|
| `userId` | number | 用戶 ID |
| `file` | File | 健康報告檔案（PDF/JPG/PNG） |

**回應（201）：**

```json
{
  "reportId": 2,
  "status": "pending",
  "message": "報告已上傳，正在解析中..."
}
```

> **注意：** 目前 MVP 版本使用模擬 AI 解析（simulated parsing），將在 Phase 2 接入真實 OCR/AI 服務。

---

#### `GET /api/reports/:id`

取得指定健康報告詳情。

**回應（200）：**

```json
{
  "id": 1,
  "userId": 1,
  "source": "questionnaire",
  "questionnaireData": { ... },
  "parsedData": {
    "healthGoals": ["energy", "immunity", "gut_health"],
    "glp1Status": { "isUsing": true, "medication": "ozempic" },
    "riskFactors": [],
    "recommendations": ["vitamin_d", "omega3", "probiotics"]
  },
  "status": "parsed",
  "createdAt": "2026-03-25T10:30:00Z"
}
```

---

#### `GET /api/users/:id/reports`

取得指定用戶的所有健康報告列表。

**回應（200）：**

```json
[
  {
    "id": 1,
    "source": "questionnaire",
    "status": "parsed",
    "createdAt": "2026-03-25T10:30:00Z"
  },
  {
    "id": 2,
    "source": "upload",
    "status": "pending",
    "createdAt": "2026-03-26T14:00:00Z"
  }
]
```

---

### 4.4 配方 API

#### `POST /api/formulas/generate`

根據健康報告生成個人化配方。

**請求體：**

```json
{
  "userId": 1,
  "reportId": 1
}
```

**回應（201）：**

```json
{
  "id": 1,
  "userId": 1,
  "reportId": 1,
  "items": [
    {
      "supplementId": 1,
      "name": "Vitamin D3",
      "nameZh": "維生素 D3",
      "tier": "advanced",
      "tierPrice": 1.8,
      "quantity": 1,
      "solubility": "fat",
      "timing": "morning"
    },
    {
      "supplementId": 2,
      "name": "Omega-3 Fish Oil",
      "nameZh": "Omega-3 魚油",
      "tier": "premium",
      "tierPrice": 4.0,
      "quantity": 2,
      "solubility": "fat",
      "timing": "morning"
    },
    {
      "supplementId": 3,
      "name": "Probiotics",
      "nameZh": "益生菌",
      "tier": "flagship",
      "tierPrice": 5.8,
      "quantity": 1,
      "solubility": "water",
      "timing": "morning"
    }
  ],
  "packType": "single",
  "totalPills": 4,
  "amPack": null,
  "pmPack": null,
  "warnings": [],
  "disclaimer": "本配方僅供參考，不構成醫療建議。如有疑問，請諮詢您的醫療專業人員。"
}
```

---

#### `GET /api/formulas/:id`

取得指定配方詳情。

**回應格式同上。**

---

#### `GET /api/users/:id/formulas`

取得指定用戶的所有配方列表。

**回應（200）：**

```json
[
  {
    "id": 1,
    "reportId": 1,
    "totalPills": 4,
    "packType": "single",
    "createdAt": "2026-03-25T11:00:00Z"
  }
]
```

---

### 4.5 定價 API

#### `POST /api/pricing/calculate`

計算訂單價格。

**請求體：**

```json
{
  "formulaId": 1,
  "months": 3
}
```

**回應（200）：**

```json
{
  "formulaId": 1,
  "months": 3,
  "days": 90,
  "breakdown": {
    "dailyPillsCost": 13.4,
    "pillsCost": 1206.0,
    "aiFee": 270.0,
    "packagingFee": 90.0,
    "subtotal": 1566.0,
    "discountRate": 0.15,
    "discount": 234.9,
    "total": 1331.1
  },
  "currency": "HKD"
}
```

---

### 4.6 訂單 API

#### `POST /api/orders/create`

建立新訂單。

**請求體：**

```json
{
  "userId": 1,
  "formulaId": 1,
  "months": 3
}
```

**回應（201）：**

```json
{
  "id": 1,
  "userId": 1,
  "formulaId": 1,
  "status": "pending_payment",
  "months": 3,
  "total": "1331.10",
  "createdAt": "2026-03-25T12:00:00Z"
}
```

---

#### `POST /api/orders/:id/pay`

模擬訂單付款。

**請求體：**

```json
{
  "paymentMethod": "credit_card"
}
```

**回應（200）：**

```json
{
  "id": 1,
  "status": "pharmacist_review",
  "message": "付款成功，訂單處理中"
}
```

> **注意：** 目前為模擬付款。Phase 1 將整合 Stripe 真實支付。狀態自動從 `paid` 推進至 `pharmacist_review`。

---

#### `GET /api/users/:id/orders`

取得指定用戶的所有訂單列表。

**回應（200）：**

```json
[
  {
    "id": 1,
    "formulaId": 1,
    "status": "pharmacist_review",
    "months": 3,
    "total": "1331.10",
    "createdAt": "2026-03-25T12:00:00Z"
  }
]
```

---

### 4.7 管理員 / 藥劑師 API

#### `GET /api/admin/orders/pending`

取得所有待審核訂單。

**需要身份：** `pharmacist` 或 `admin`

**回應（200）：**

```json
[
  {
    "id": 1,
    "userId": 1,
    "userName": "張三",
    "formulaId": 1,
    "status": "pharmacist_review",
    "months": 3,
    "total": "1331.10",
    "formula": {
      "items": [ ... ],
      "totalPills": 4,
      "packType": "single",
      "warnings": []
    },
    "createdAt": "2026-03-25T12:00:00Z"
  }
]
```

---

#### `GET /api/admin/orders`

取得所有訂單（含歷史記錄）。

**需要身份：** `pharmacist` 或 `admin`

**回應格式同上，包含所有狀態的訂單。**

---

#### `POST /api/admin/orders/:id/review`

藥劑師提交訂單審核結果。

**需要身份：** `pharmacist` 或 `admin`

**請求體：**

```json
{
  "action": "approve",
  "note": "配方安全，無交互風險，批准出貨。"
}
```

或拒絕：

```json
{
  "action": "reject",
  "note": "用戶正在服用華法林，Omega-3 劑量需調整。建議與主治醫師確認。"
}
```

**回應（200）：**

```json
{
  "id": 1,
  "status": "approved",
  "pharmacistNote": "配方安全，無交互風險，批准出貨。",
  "reviewedAt": "2026-03-25T14:00:00Z"
}
```

---

### 4.8 補充品 API

#### `GET /api/supplements`

取得所有可用補充品列表。

**回應（200）：**

```json
[
  {
    "id": 1,
    "name": "Vitamin D3",
    "nameZh": "維生素 D3",
    "category": "vitamin",
    "solubility": "fat",
    "timing": "morning",
    "tierPrice": {
      "basic": 1.2,
      "advanced": 1.8,
      "premium": 4.0,
      "flagship": 5.8
    },
    "defaultTier": "advanced",
    "antagonists": []
  },
  {
    "id": 2,
    "name": "Zinc",
    "nameZh": "鋅",
    "category": "mineral",
    "solubility": "water",
    "timing": "morning",
    "tierPrice": {
      "basic": 1.2,
      "advanced": 1.8,
      "premium": 4.0,
      "flagship": 5.8
    },
    "defaultTier": "basic",
    "antagonists": ["magnesium", "calcium"]
  }
]
```

---

### 4.9 API 端點總覽

| 方法 | 路徑 | 說明 | 需認證 |
|------|------|------|--------|
| POST | `/api/auth/register` | 用戶註冊 | ✗ |
| POST | `/api/auth/login` | 用戶登入 | ✗ |
| POST | `/api/questionnaire/submit` | 提交健康問卷 | ✓ |
| POST | `/api/reports/upload` | 上傳健康報告 | ✓ |
| GET | `/api/reports/:id` | 取得報告詳情 | ✓ |
| GET | `/api/users/:id/reports` | 用戶報告列表 | ✓ |
| POST | `/api/formulas/generate` | 生成配方 | ✓ |
| GET | `/api/formulas/:id` | 取得配方詳情 | ✓ |
| GET | `/api/users/:id/formulas` | 用戶配方列表 | ✓ |
| POST | `/api/pricing/calculate` | 計算價格 | ✓ |
| POST | `/api/orders/create` | 建立訂單 | ✓ |
| POST | `/api/orders/:id/pay` | 訂單付款 | ✓ |
| GET | `/api/users/:id/orders` | 用戶訂單列表 | ✓ |
| GET | `/api/supplements` | 補充品列表 | ✗ |
| GET | `/api/admin/orders/pending` | 待審核訂單 | ✓ (admin) |
| GET | `/api/admin/orders` | 全部訂單 | ✓ (admin) |
| POST | `/api/admin/orders/:id/review` | 審核訂單 | ✓ (admin) |

---

## 5. 前端頁面結構

### 5.1 頁面路由總覽

| 路徑 | 頁面名稱 | 說明 |
|------|---------|------|
| `/` | Landing Page | 品牌首頁 |
| `/questionnaire` | 健康問卷 | 5 步動態表單 |
| `/upload` | 報告上傳 | 檔案上傳 + 模擬 AI 解析 |
| `/formula/:id` | 配方結果 | 補充品卡片展示 |
| `/cart/:formulaId` | 購物車 | 時長選擇 + 價格明細 |
| `/order/:id` | 訂單狀態 | 進度追蹤器 |
| `/admin` | 藥劑師後台 | 待審核/全部訂單管理 |

### 5.2 Landing Page（`/`）

品牌首頁，包含以下區塊：

```
┌─────────────────────────────────────────┐
│  導航列 (Navbar)                         │
│  Logo | 功能 | 定價 | 登入/註冊          │
├─────────────────────────────────────────┤
│  Hero 區域                               │
│  主標題 + 副標題 + CTA 按鈕              │
│  "AI 驅動的個人化營養方案"               │
├─────────────────────────────────────────┤
│  運作流程 (How It Works)                 │
│  Step 1: 問卷 → Step 2: AI 分析          │
│  Step 3: 配方 → Step 4: 送到府           │
├─────────────────────────────────────────┤
│  功能特色 (Features)                     │
│  日本製造 | AI 個人化 | 藥劑師審核       │
├─────────────────────────────────────────┤
│  定價方案 (Pricing)                      │
│  基礎 / 進階 / 精選 / 旗艦              │
├─────────────────────────────────────────┤
│  認證對話框 (Auth Dialog)                │
│  登入 / 註冊切換表單                     │
├─────────────────────────────────────────┤
│  頁尾 (Footer)                           │
└─────────────────────────────────────────┘
```

**關鍵元件：**
- `HeroSection` — 漸層背景、主標題、CTA
- `HowItWorks` — 步驟卡片橫向排列
- `FeaturesSection` — 圖標 + 說明卡片
- `PricingSection` — 定價階層比較表
- `AuthDialog` — shadcn/ui Dialog，含登入/註冊 Tab 切換

### 5.3 健康問卷（`/questionnaire`）

5 步動態表單，使用進度條指示當前步驟：

```
步驟 1：基本資料（年齡、性別、身高、體重）
  ↓
步驟 2：健康目標（多選，最多 5 項）
  ↓
步驟 3：生活方式（運動、飲食、壓力、睡眠）
  ↓
步驟 4：醫療資訊（用藥、過敏、既有疾病）
  ↓
步驟 5：GLP-1 狀態（是否使用、藥物名稱、使用時長）
```

**關鍵元件：**
- `QuestionnaireProgress` — 步驟進度條
- `StepBasicInfo` — 數值輸入 + 下拉選單
- `StepHealthGoals` — 可選卡片網格
- `StepLifestyle` — Radio Group 選擇
- `StepMedical` — 動態輸入列表（可新增/移除）
- `StepGlp1` — 條件渲染（根據是否使用 GLP-1 顯示不同欄位）

**表單狀態管理：**

```typescript
// 使用 React useState 或 useReducer 管理多步驟表單
const [currentStep, setCurrentStep] = useState(1);
const [formData, setFormData] = useState<QuestionnaireData>({
  step1_basicInfo: { age: 0, gender: '', height: 0, weight: 0 },
  step2_healthGoals: { goals: [], priority: '' },
  step3_lifestyle: { ... },
  step4_medical: { ... },
  step5_glp1: { ... },
});

function handleNext() {
  if (validateStep(currentStep, formData)) {
    setCurrentStep(prev => Math.min(prev + 1, 5));
  }
}

function handleBack() {
  setCurrentStep(prev => Math.max(prev - 1, 1));
}

async function handleSubmit() {
  const response = await fetch('/api/questionnaire/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, answers: formData }),
  });
  const { reportId } = await response.json();
  // 自動生成配方
  const formulaRes = await fetch('/api/formulas/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, reportId }),
  });
  const formula = await formulaRes.json();
  navigate(`/formula/${formula.id}`);
}
```

### 5.4 報告上傳（`/upload`）

```
┌─────────────────────────────────────┐
│  上傳健康報告                        │
│                                     │
│  ┌─────────────────────────────┐    │
│  │  拖曳檔案至此處              │    │
│  │  或 點擊選擇檔案            │    │
│  │  支援 PDF, JPG, PNG         │    │
│  └─────────────────────────────┘    │
│                                     │
│  [已上傳檔案預覽]                   │
│                                     │
│  ● 模擬 AI 解析中... (進度條)       │
│                                     │
│  [生成我的配方] 按鈕                │
└─────────────────────────────────────┘
```

**關鍵元件：**
- `FileDropzone` — 拖放 + 點擊上傳
- `FilePreview` — 已上傳檔案的縮圖/名稱
- `ParsingProgress` — 模擬 AI 解析動畫

### 5.5 配方結果（`/formula/:id`）

```
┌─────────────────────────────────────┐
│  您的專屬配方                        │
│  每日 X 粒 | 單包/雙包(AM/PM)       │
│                                     │
│  ┌──────┐ ┌──────┐ ┌──────┐        │
│  │ 維D3 │ │ 魚油 │ │益生菌│        │
│  │ 進階  │ │ 精選 │ │ 旗艦 │        │
│  │$1.8/粒│ │$4.0/粒│ │$5.8/粒│       │
│  │ 早晨  │ │ 早晨 │ │ 早晨 │        │
│  └──────┘ └──────┘ └──────┘        │
│                                     │
│  ⚠️ 警告訊息（如有拮抗）            │
│                                     │
│  免責聲明文字                        │
│                                     │
│  [前往購買] 按鈕                     │
└─────────────────────────────────────┘
```

**關鍵元件：**
- `FormulaSummary` — 總覽（粒數、包裝方式）
- `SupplementCard` — 每項補充品卡片（名稱、階層、價格、服用時間）
- `WarningBanner` — 拮抗警告（如有）
- `DisclaimerText` — 免責聲明

### 5.6 購物車（`/cart/:formulaId`）

```
┌─────────────────────────────────────┐
│  訂購方案                            │
│                                     │
│  ○ 1 個月        HK$XXX            │
│  ○ 2 個月 -10%   HK$XXX            │
│  ● 3 個月 -15%   HK$XXX  ← 最受歡迎│
│                                     │
│  ─────────────────────────────      │
│  價格明細                            │
│  補充品費用        HK$X,XXX         │
│  AI 配方費          HK$XXX          │
│  包裝費             HK$XXX          │
│  小計              HK$X,XXX         │
│  折扣 (15%)       -HK$XXX          │
│  ─────────────────────────────      │
│  總計              HK$X,XXX         │
│                                     │
│  [確認下單] 按鈕                     │
└─────────────────────────────────────┘
```

**關鍵元件：**
- `DurationSelector` — 月份選擇（Radio Group / 卡片式）
- `PricingBreakdown` — 價格分項明細表
- `DiscountBadge` — 折扣標籤

### 5.7 訂單狀態（`/order/:id`）

```
┌─────────────────────────────────────┐
│  訂單 #1                             │
│                                     │
│  ●────●────◐────○────○              │
│  付款  確認  審核中  出貨  送達      │
│                                     │
│  訂單詳情                            │
│  配方：4 粒/日，3 個月               │
│  總計：HK$1,331.10                  │
│  建立時間：2026-03-25               │
│                                     │
│  [查看配方詳情] 連結                 │
└─────────────────────────────────────┘
```

**關鍵元件：**
- `ProgressStepper` — 多步驟進度指示器
- `OrderDetails` — 訂單摘要資訊
- 狀態自動輪詢或 WebSocket 更新（未來）

### 5.8 藥劑師後台（`/admin`）

```
┌─────────────────────────────────────────┐
│  藥劑師管理後台                          │
│                                         │
│  [待審核] [全部訂單]  ← Tab 切換        │
│                                         │
│  ┌─────────────────────────────────┐    │
│  │ 訂單 #1 | 張三 | 4粒/日 | 3個月 │    │
│  │ 狀態：待審核                     │    │
│  │ [查看詳情] [審核]               │    │
│  ├─────────────────────────────────┤    │
│  │ 訂單 #2 | 李四 | 8粒/日 | 1個月 │    │
│  │ 狀態：待審核                     │    │
│  │ [查看詳情] [審核]               │    │
│  └─────────────────────────────────┘    │
│                                         │
│  審核對話框 (Dialog)                     │
│  ┌─────────────────────────────────┐    │
│  │ 配方詳情展示                     │    │
│  │ 備註輸入框                       │    │
│  │ [批准] [拒絕] 按鈕              │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

**關鍵元件：**
- `AdminTabs` — 待審核 / 全部訂單切換
- `OrderTable` — 訂單列表表格
- `ReviewDialog` — shadcn/ui Dialog，含配方詳情 + 備註 + 操作按鈕
- `FormulaDetailView` — 配方內容展示（含 AM/PM 分包視圖）

---

## 6. AI 工具使用指南（Cursor / Replit）

### 6.1 Cursor AI 使用方式

[Cursor](https://cursor.sh) 是一款 AI 驅動的程式碼編輯器，適合快速擴展 Zuply 的功能。以下是最佳使用方式：

#### 基本原則

1. **上下文提供**：開啟相關文件後再提問，讓 Cursor 理解專案架構
2. **具體指令**：指明要修改的文件、元件、API 路徑
3. **分步操作**：複雜功能拆分為多個小任務
4. **驗證結果**：每次生成後立即測試

#### 開啟專案時建議加入的上下文文件

```
@zuply-dev-guide.md    ← 本文件
@shared/schema.ts      ← 資料庫 Schema
@server/routes.ts      ← API 路由
@server/storage.ts     ← 資料存取層
```

### 6.2 常用 Prompt 範例

#### 整合 Stripe 支付

```
Prompt:
「在購物車頁面 (/cart/:formulaId) 整合真實的 Stripe 支付功能。

需求：
1. 在 server 端建立 POST /api/payments/create-checkout-session 端點
2. 使用 Stripe Checkout Session，傳入訂單金額（HKD）和配方資訊
3. 前端在 [確認下單] 按鈕點擊後跳轉至 Stripe Checkout
4. 建立 POST /api/webhooks/stripe 接收 Stripe webhook
5. 付款成功後將訂單狀態更新為 pharmacist_review
6. 付款失敗/取消後導回購物車頁面

參考 schema：@shared/schema.ts 中的 orders 表
參考路由：@server/routes.ts 中的 /api/orders/:id/pay

環境變數需要：
- STRIPE_SECRET_KEY
- STRIPE_PUBLISHABLE_KEY
- STRIPE_WEBHOOK_SECRET」
```

#### 實作 OCR 報告解析

```
Prompt:
「實作真實的 AI/OCR 健康報告解析功能，替換目前的模擬解析。

需求：
1. 用戶上傳 PDF/圖片後，將檔案發送至 OCR 服務（使用 Google Cloud Vision 或 Azure Form Recognizer）
2. OCR 解析結果經過後處理，提取：
   - 血液檢查數值（血紅蛋白、白血球、血小板等）
   - 營養指標（維生素 D、B12、鐵等）
   - 肝腎功能指標
3. 將提取的結構化數據存入 health_reports.parsedData
4. 更新 report status 為 'parsed' 或 'failed'
5. 根據解析結果自動匹配建議的補充品

修改檔案：
- @server/routes.ts: /api/reports/upload 端點
- @server/storage.ts: 新增 OCR 服務調用邏輯
- @shared/schema.ts: 如需要更新 parsedData 的型別定義」
```

#### 新增郵件通知

```
Prompt:
「為訂單狀態變更新增 Email 通知功能。

需求：
1. 使用 Resend 或 SendGrid 作為郵件服務
2. 在以下狀態變更時發送通知：
   - 訂單建立成功 → 確認郵件
   - 付款成功 → 收據 + 預計出貨時間
   - 藥劑師審核通過 → 出貨通知
   - 藥劑師審核拒絕 → 退款通知 + 原因
   - 訂單已出貨 → 物流追蹤號
3. 郵件模板使用 React Email 或 MJML
4. 支援繁體中文內容
5. 在 server/services/ 目錄下建立 email.service.ts

環境變數需要：
- EMAIL_API_KEY
- EMAIL_FROM_ADDRESS」
```

#### 實作即時藥劑師聊天

```
Prompt:
「在訂單頁面新增即時藥劑師聊天功能。

需求：
1. 使用 WebSocket（Socket.io）實現即時通訊
2. 用戶在訂單頁面可以向藥劑師發起諮詢
3. 藥劑師後台顯示所有進行中的聊天列表
4. 聊天記錄需持久化存儲至資料庫
5. 支援文字訊息和圖片傳送
6. 新增資料庫表：chats 和 chat_messages
7. 藥劑師離線時顯示「將在工作時間回覆」

修改檔案：
- @shared/schema.ts: 新增 chats, chat_messages 表
- @server/index.ts: 整合 Socket.io
- @server/routes.ts: 新增聊天相關 REST API
- 新增前端元件 ChatWidget 和 ChatPanel」
```

### 6.3 Replit 部署指南

#### 專案設定

1. **匯入專案**：從 GitHub repo 匯入或上傳專案文件至 Replit
2. **設定 Run Command**：

```bash
# .replit 文件配置
run = "npm run dev"

[nix]
channel = "stable-24_05"

[deployment]
run = ["sh", "-c", "npm run build && npm start"]
```

3. **安裝依賴**：

```bash
npm install
```

#### 環境變數設定

在 Replit 的 **Secrets** 面板（鎖頭圖標）中設定以下環境變數：

```bash
# 必要（現有 MVP）
DATABASE_URL=./data/zuply.db
SESSION_SECRET=<隨機生成的密鑰>
JWT_SECRET=<隨機生成的密鑰>
NODE_ENV=production

# Phase 1: Stripe 支付
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Phase 2: 檔案存儲
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=zuply-uploads
AWS_REGION=ap-east-1

# Phase 2: OCR 服務
GOOGLE_CLOUD_VISION_API_KEY=...
# 或
AZURE_FORM_RECOGNIZER_ENDPOINT=...
AZURE_FORM_RECOGNIZER_KEY=...

# Phase 2: Email 服務
EMAIL_API_KEY=...
EMAIL_FROM_ADDRESS=noreply@zuply.com

# Phase 5: 多語言（可選）
DEFAULT_LOCALE=zh-TW
```

#### 部署步驟

```bash
# 1. 建置前端
npm run build

# 2. 執行資料庫遷移
npx drizzle-kit push

# 3. 啟動生產伺服器
npm start
```

#### Replit 注意事項

- **持久存儲**：SQLite 資料庫檔案需放在 Replit 的持久存儲目錄中
- **自動休眠**：免費方案會自動休眠，建議使用 Replit 的 Always On（付費）功能
- **自訂域名**：在 Replit 設定中可綁定自訂域名（如 app.zuply.com）
- **效能**：正式環境建議升級至 Replit 的 Boosted 方案

---

## 7. 下一步開發路線圖

### Phase 1：支付與存儲基礎（預計 2-3 週）

| 任務 | 說明 | 優先級 |
|------|------|--------|
| Stripe 支付整合 | 替換模擬付款，實現真實信用卡/Apple Pay/Google Pay 支付 | 🔴 高 |
| S3 檔案上傳 | 健康報告上傳至 AWS S3，替換本地存儲 | 🔴 高 |
| Webhook 處理 | Stripe webhook 接收付款確認/退款通知 | 🔴 高 |
| 基本錯誤處理 | 全局錯誤邊界、API 錯誤統一格式 | 🟡 中 |

### Phase 2：AI 能力與通訊（預計 3-4 週）

| 任務 | 說明 | 優先級 |
|------|------|--------|
| OCR 報告解析 | 整合 Google Cloud Vision / Azure Form Recognizer | 🔴 高 |
| AI 配方優化 | 接入 LLM（如 GPT-4）提供更智能的配方建議 | 🟡 中 |
| Email 通知 | 訂單狀態變更自動發送通知郵件 | 🔴 高 |
| SMS 通知 | 重要狀態（出貨、送達）發送簡訊通知 | 🟡 中 |
| 管理後台增強 | 數據統計儀表板、用戶管理、補充品管理 | 🟡 中 |

### Phase 3：訂閱與自動續訂（預計 2-3 週）

| 任務 | 說明 | 優先級 |
|------|------|--------|
| Stripe Subscriptions | 實現自動續訂、取消、暫停功能 | 🔴 高 |
| 續訂提醒 | 到期前 7 天提醒用戶續訂 | 🟡 中 |
| 配方調整 | 續訂時允許用戶修改配方 | 🟡 中 |
| 優惠券系統 | 推薦碼、折扣碼功能 | 🟢 低 |

### Phase 4：行動應用上線（預計 4-6 週）

| 任務 | 說明 | 優先級 |
|------|------|--------|
| React Native 基礎 | Expo Router 導航、基本頁面框架 | 🔴 高 |
| API 整合 | 對接現有後端 API | 🔴 高 |
| Push 通知 | 訂單狀態推送通知 | 🟡 中 |
| App Store 提交 | iOS/Android 商店上架準備 | 🔴 高 |
| Deep Linking | 網頁連結跳轉至 App | 🟢 低 |

### Phase 5：進階功能（預計 4-6 週）

| 任務 | 說明 | 優先級 |
|------|------|--------|
| 藥劑師即時聊天 | WebSocket 即時通訊功能 | 🟡 中 |
| 多語言支持 | 繁體中文、簡體中文、英文 | 🟡 中 |
| 健康追蹤 | 用戶健康指標長期追蹤與報告 | 🟢 低 |
| 社群功能 | 用戶評價、推薦機制 | 🟢 低 |
| B2B 企業方案 | 企業員工健康福利整合 | 🟢 低 |

### 技術債務與持續改善

| 任務 | 說明 |
|------|------|
| PostgreSQL 遷移 | 從 SQLite 遷移至 PostgreSQL（生產環境所需） |
| 測試覆蓋 | 單元測試（Vitest）、E2E 測試（Playwright） |
| CI/CD | GitHub Actions 自動化測試與部署 |
| 效能優化 | 圖片 CDN、API 快取、Lazy Loading |
| 安全強化 | Rate Limiting、CORS 設定、SQL Injection 防護、HTTPS |
| 日誌與監控 | 結構化日誌、錯誤追蹤（Sentry）、APM |

---

## 附錄

### A. 常用開發指令

```bash
# 啟動開發伺服器（前後端同時啟動）
npm run dev

# 僅啟動後端
npm run dev:server

# 僅啟動前端
npm run dev:client

# 建置生產版本
npm run build

# 資料庫遷移
npx drizzle-kit generate   # 生成遷移檔
npx drizzle-kit push        # 執行遷移
npx drizzle-kit studio      # 開啟 Drizzle Studio（資料庫 GUI）

# 型別檢查
npx tsc --noEmit

# 程式碼格式化
npx prettier --write .
```

### B. 推薦 VS Code / Cursor 擴充套件

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "prisma.prisma",
    "ms-vscode.vscode-typescript-next"
  ]
}
```

### C. GLP-1 伴侶營養建議對照表

| GLP-1 副作用 | 建議補充品 | 說明 |
|-------------|-----------|------|
| 食慾減退 | 綜合維生素、蛋白質粉 | 補充因進食減少而缺失的營養 |
| 噁心 | 薑黃素、維生素 B6 | 緩解消化不適 |
| 便秘 | 益生菌、纖維素 | 促進腸道健康 |
| 肌肉流失 | BCAA、維生素 D、鈣 | 維持肌肉質量與骨骼健康 |
| 疲勞 | CoQ10、鐵、維生素 B12 | 提升能量代謝 |
| 脫髮 | 生物素、鋅、鐵 | 支持毛髮健康 |

---

> **文件版本：** v1.0  
> **最後更新：** 2026 年 3 月 27 日  
> **維護者：** Zuply 開發團隊  
> **聯絡方式：** dev@zuply.com
