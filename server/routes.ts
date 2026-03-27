import type { Express, Request, Response } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { questionnaireSchema } from "@shared/schema";
import { z } from "zod";

// ─── Supplement Catalog (seed data) ────────────────────────
const SUPPLEMENT_CATALOG = [
  { name: "NMN", nameZh: "煙酰胺單核苷酸", category: "longevity", solubility: "WATER" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 0, advanced: 0, premium: 4.0, flagship: 5.8 }), defaultTier: "premium" as const, description: "Supports cellular NAD+ production for anti-aging", descriptionZh: "支持細胞 NAD+ 生產，抗衰老", antagonists: "[]", madeInJapan: true },
  { name: "Omega-3 Fish Oil", nameZh: "Omega-3 魚油", category: "omega", solubility: "FAT" as const, timing: "PM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 4.0, flagship: 5.8 }), defaultTier: "advanced" as const, description: "Supports cardiovascular health and brain function", descriptionZh: "支持心血管健康與大腦功能", antagonists: "[]", madeInJapan: true },
  { name: "Vitamin D3", nameZh: "維生素 D3", category: "vitamin", solubility: "FAT" as const, timing: "PM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Supports immune system and bone health", descriptionZh: "支持免疫系統與骨骼健康", antagonists: "[]", madeInJapan: true },
  { name: "Magnesium Glycinate", nameZh: "甘氨酸鎂", category: "mineral", solubility: "WATER" as const, timing: "PM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Supports muscle relaxation and sleep quality", descriptionZh: "幫助肌肉放鬆和睡眠質量", antagonists: JSON.stringify(["Zinc"]), madeInJapan: true },
  { name: "Vitamin B Complex", nameZh: "維生素 B 群", category: "vitamin", solubility: "WATER" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Supports energy metabolism and nervous system", descriptionZh: "支持能量代謝與神經系統", antagonists: "[]", madeInJapan: true },
  { name: "Probiotics", nameZh: "益生菌", category: "probiotic", solubility: "NEUTRAL" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "advanced" as const, description: "Supports gut microbiome and immune health", descriptionZh: "支持腸道菌群與免疫健康", antagonists: "[]", madeInJapan: true },
  { name: "CoQ10", nameZh: "輔酶 Q10", category: "longevity", solubility: "FAT" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 0, advanced: 1.8, premium: 4.0, flagship: 0 }), defaultTier: "advanced" as const, description: "Cellular energy production for heart and brain", descriptionZh: "細胞發電機燃料，支持心臟與大腦", antagonists: "[]", madeInJapan: true },
  { name: "Vitamin C", nameZh: "維生素 C", category: "vitamin", solubility: "WATER" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 0, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Immune defense and collagen synthesis", descriptionZh: "強化免疫防線，幫助膠原蛋白合成", antagonists: "[]", madeInJapan: true },
  { name: "Zinc", nameZh: "鋅", category: "mineral", solubility: "WATER" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Supports immune function and wound healing", descriptionZh: "支持免疫功能與傷口癒合", antagonists: JSON.stringify(["Magnesium Glycinate", "Calcium"]), madeInJapan: true },
  { name: "Vitamin K2", nameZh: "維生素 K2", category: "vitamin", solubility: "FAT" as const, timing: "PM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Directs calcium to bones, supports cardiovascular health", descriptionZh: "引導鈣質至骨骼，支持心血管健康", antagonists: "[]", madeInJapan: true },
  { name: "L-Theanine", nameZh: "L-茶氨酸", category: "amino", solubility: "WATER" as const, timing: "PM" as const, tierPrice: JSON.stringify({ basic: 1.2, advanced: 1.8, premium: 0, flagship: 0 }), defaultTier: "basic" as const, description: "Promotes relaxation and focus without drowsiness", descriptionZh: "促進放鬆與專注，不引起嗜睡", antagonists: "[]", madeInJapan: true },
  { name: "Whey Protein Peptides", nameZh: "乳清蛋白肽", category: "protein", solubility: "WATER" as const, timing: "AM" as const, tierPrice: JSON.stringify({ basic: 0, advanced: 1.8, premium: 4.0, flagship: 0 }), defaultTier: "advanced" as const, description: "Prevents muscle loss during weight management", descriptionZh: "防止體重管理期間肌肉流失", antagonists: "[]", madeInJapan: true },
];

function seedSupplements() {
  const existing = storage.getAllSupplements();
  if (existing.length === 0) {
    for (const s of SUPPLEMENT_CATALOG) {
      storage.createSupplement(s);
    }
  }
}

// ─── AI Formula Generation Engine ──────────────────────────
interface FormulaItem {
  supplementId: number;
  name: string;
  nameZh: string;
  tier: string;
  pricePerPill: number;
  reasoning: string;
  reasoningZh: string;
  timing: "AM" | "PM" | "ANY";
  solubility: string;
}

function generateFormula(parsedData: any): {
  items: FormulaItem[];
  packType: "SINGLE" | "DOUBLE";
  totalPills: number;
  amPack: FormulaItem[];
  pmPack: FormulaItem[];
  warnings: string[];
  disclaimer: string;
} {
  const allSupps = storage.getAllSupplements();
  const selectedItems: FormulaItem[] = [];
  const warnings: string[] = [];
  
  const data = typeof parsedData === "string" ? JSON.parse(parsedData) : parsedData;

  // Rule-based formula generation based on questionnaire/report data
  const goals: string[] = data.healthGoals || [];
  const stress = data.stressLevel || 3;
  const sleep = data.sleepHours || "7_to_9";
  const diet = data.dietType || "balanced";
  const exercise = data.exerciseFrequency || "1_2_times";
  const isGlp1 = data.isUsingGlp1 || false;
  const conditions: string[] = data.medicalConditions || [];
  const age = data.age || 35;
  const sun = data.sunExposure || "less_15min";
  const smoking = data.smoking || false;
  const alcohol = data.alcohol || "none";
  
  function addSupplement(name: string, reason: string, reasonZh: string) {
    const supp = allSupps.find(s => s.name === name);
    if (!supp || selectedItems.find(i => i.name === name)) return;
    const prices = JSON.parse(supp.tierPrice);
    const tier = supp.defaultTier;
    const price = prices[tier] || 1.2;
    if (price === 0) return; // Not available in default tier
    selectedItems.push({
      supplementId: supp.id,
      name: supp.name,
      nameZh: supp.nameZh,
      tier,
      pricePerPill: price,
      reasoning: reason,
      reasoningZh: reasonZh,
      timing: supp.timing as "AM" | "PM" | "ANY",
      solubility: supp.solubility,
    });
  }

  // Core recommendations (almost everyone)
  addSupplement("Vitamin D3", "Indoor lifestyle in Hong Kong — most people are deficient", "香港室內工作者普遍缺乏維生素 D3");
  
  if (sun === "less_15min") {
    // Already added D3 above
  }

  // Stress & Sleep
  if (stress >= 3 || sleep === "less_than_5" || sleep === "5_to_7") {
    addSupplement("Magnesium Glycinate", "Supports muscle relaxation and sleep quality under stress", "在壓力下幫助肌肉放鬆和改善睡眠質量");
  }
  if (stress >= 4) {
    addSupplement("L-Theanine", "Promotes calm focus under high stress", "在高壓力下促進冷靜專注");
  }
  
  // Energy & Metabolism
  if (goals.includes("energy") || goals.includes("metabolism")) {
    addSupplement("Vitamin B Complex", "Supports energy metabolism and reduces fatigue", "支持能量代謝，減少疲勞");
    addSupplement("CoQ10", "Cellular energy production for sustained vitality", "細胞能量生產，維持持久活力");
  }
  
  // Immune
  if (goals.includes("immunity") || smoking) {
    addSupplement("Vitamin C", "Strengthens immune defense", "強化免疫防線");
    addSupplement("Zinc", "Essential mineral for immune function", "免疫功能必需礦物質");
  }
  
  // Heart & Cardiovascular
  if (goals.includes("cardiovascular") || age >= 40) {
    addSupplement("Omega-3 Fish Oil", "Supports cardiovascular health and brain clarity", "支持心血管健康與大腦清晰度");
    addSupplement("Vitamin K2", "Directs calcium to bones, protects arteries", "引導鈣質至骨骼，保護動脈");
  }
  
  // Gut Health
  if (goals.includes("digestion") || diet === "low_carb" || diet === "keto") {
    addSupplement("Probiotics", "Supports gut microbiome balance", "支持腸道菌群平衡");
  }
  
  // Anti-aging / Longevity
  if (goals.includes("longevity") || goals.includes("anti_aging")) {
    addSupplement("NMN", "Supports cellular NAD+ for anti-aging", "支持細胞 NAD+ 生產，抗衰老");
    addSupplement("CoQ10", "Cellular energy and anti-oxidant protection", "細胞能量與抗氧化保護");
  }
  
  // GLP-1 specific
  if (isGlp1) {
    addSupplement("Vitamin B Complex", "GLP-1 users at higher risk of B1 deficiency", "GLP-1 用戶面臨 B1 缺乏風險");
    addSupplement("Whey Protein Peptides", "Prevents muscle loss during GLP-1 appetite suppression", "防止 GLP-1 食慾抑制期間肌肉流失");
    addSupplement("Zinc", "Supports immune function during caloric restriction", "在卡路里限制期間支持免疫功能");
    addSupplement("Magnesium Glycinate", "Electrolyte support during weight management", "體重管理期間電解質支持");
    warnings.push("GLP-1 users should monitor vitamin B1 and protein intake regularly");
  }
  
  // Weight management
  if (goals.includes("weight")) {
    addSupplement("Omega-3 Fish Oil", "Supports metabolic health during weight management", "在體重管理期間支持代謝健康");
    addSupplement("Vitamin B Complex", "Energy metabolism support", "能量代謝支持");
  }
  
  // Exercise
  if (exercise === "3_4_times" || exercise === "daily") {
    addSupplement("CoQ10", "Supports high-intensity exercise recovery", "支持高強度運動恢復");
    addSupplement("Magnesium Glycinate", "Muscle recovery and cramp prevention", "肌肉恢復與抽筋預防");
  }
  
  // Alcohol
  if (alcohol === "regular" || alcohol === "heavy") {
    addSupplement("Vitamin B Complex", "Alcohol depletes B vitamins", "酒精消耗維生素 B");
    addSupplement("Vitamin C", "Antioxidant protection against alcohol damage", "抗氧化保護，對抗酒精損害");
  }

  // Ensure we have at least 3 supplements
  if (selectedItems.length < 3) {
    addSupplement("Vitamin C", "Baseline immune and antioxidant support", "基礎免疫與抗氧化支持");
    addSupplement("Vitamin B Complex", "Baseline energy metabolism support", "基礎能量代謝支持");
  }

  // Cap at 12 pills max
  const cappedItems = selectedItems.slice(0, 12);
  const totalPills = cappedItems.length;
  
  // Pack type: ≤ 6 = SINGLE, ≥ 7 = DOUBLE (AM/PM)
  const packType = totalPills >= 7 ? "DOUBLE" : "SINGLE";
  
  let amPack: FormulaItem[] = [];
  let pmPack: FormulaItem[] = [];
  
  if (packType === "DOUBLE") {
    // Smart distribution: water-soluble AM, fat-soluble PM
    amPack = cappedItems.filter(i => i.timing === "AM" || (i.timing === "ANY" && i.solubility === "WATER"));
    pmPack = cappedItems.filter(i => i.timing === "PM" || (i.timing === "ANY" && i.solubility === "FAT"));
    // Balance: if one pack has too many, move neutrals
    const anyItems = cappedItems.filter(i => i.timing === "ANY" && i.solubility === "NEUTRAL");
    for (const item of anyItems) {
      if (amPack.length <= pmPack.length) {
        amPack.push(item);
      } else {
        pmPack.push(item);
      }
    }
    // Ensure no pack exceeds 6
    while (amPack.length > 6 && pmPack.length < 6) {
      pmPack.push(amPack.pop()!);
    }
    while (pmPack.length > 6 && amPack.length < 6) {
      amPack.push(pmPack.pop()!);
    }
  }

  const disclaimer = "此配方基於您提供的健康資訊由 AI 生成，僅供參考。如有任何健康疑慮，請諮詢醫療專業人員。Zuply 建議所有配方經藥劑師審核後方可出貨。";

  return {
    items: cappedItems,
    packType,
    totalPills,
    amPack,
    pmPack,
    warnings,
    disclaimer,
  };
}

// ─── Pricing Calculator ────────────────────────────────────
function calculatePricing(items: FormulaItem[], months: number) {
  const dailyPillCost = items.reduce((sum, item) => sum + item.pricePerPill, 0);
  const daysPerMonth = 30;
  const totalDays = daysPerMonth * months;
  
  const subtotal = dailyPillCost * totalDays;
  const aiFee = 3 * totalDays; // HK$3/day
  const packagingFee = 1 * totalDays; // HK$1/day
  
  // Loyalty discount
  let discountPercent = 0;
  if (months === 2) discountPercent = 10;
  if (months === 3) discountPercent = 15;
  
  const discountedSubtotal = subtotal * (1 - discountPercent / 100);
  const totalPrice = discountedSubtotal + aiFee + packagingFee;
  
  return {
    dailyPillCost,
    subtotal,
    aiFee,
    packagingFee,
    discountPercent,
    discountedSubtotal,
    totalPrice,
    months,
    totalDays,
  };
}

export function registerRoutes(server: Server, app: Express) {
  // Seed supplements on startup
  seedSupplements();

  // ─── Auth Routes ────────────────────────────────────────
  app.post("/api/auth/register", (req: Request, res: Response) => {
    try {
      const { email, name, password } = req.body;
      if (!email || !name || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const existing = storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ error: "Email already registered" });
      }
      const user = storage.createUser({ email, name, password, role: "USER" });
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const user = storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Questionnaire Submit ───────────────────────────────
  app.post("/api/questionnaire/submit", (req: Request, res: Response) => {
    try {
      const { userId, answers } = req.body;
      if (!userId || !answers) {
        return res.status(400).json({ error: "Missing userId or answers" });
      }
      
      const parsed = questionnaireSchema.safeParse(answers);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid questionnaire data", details: parsed.error.errors });
      }
      
      // Create health report from questionnaire
      const report = storage.createReport({
        userId,
        source: "QUESTIONNAIRE",
        questionnaireData: JSON.stringify(parsed.data),
        parsedData: JSON.stringify(parsed.data),
        status: "PARSED",
      });
      
      // Generate formula
      const formulaResult = generateFormula(parsed.data);
      
      const formula = storage.createFormula({
        userId,
        reportId: report.id,
        items: JSON.stringify(formulaResult.items),
        packType: formulaResult.packType,
        totalPills: formulaResult.totalPills,
        amPack: formulaResult.amPack.length > 0 ? JSON.stringify(formulaResult.amPack) : null,
        pmPack: formulaResult.pmPack.length > 0 ? JSON.stringify(formulaResult.pmPack) : null,
        aiRawOutput: JSON.stringify(formulaResult),
        warnings: JSON.stringify(formulaResult.warnings),
        disclaimer: formulaResult.disclaimer,
      });
      
      res.json({ report, formula, pricing: calculatePricing(formulaResult.items, 1) });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Report Upload (simulate) ───────────────────────────
  app.post("/api/reports/upload", (req: Request, res: Response) => {
    try {
      const { userId, fileName } = req.body;
      // In MVP, simulate file upload and parsing
      const report = storage.createReport({
        userId,
        source: "FILE",
        fileName: fileName || "health_report.pdf",
        fileUrl: "/uploads/simulated",
        status: "PARSING",
      });
      
      // Simulate AI parsing with sample data
      setTimeout(() => {
        const simulatedParsedData = {
          age: 35,
          sex: "male",
          heightCm: 175,
          weightKg: 78,
          healthGoals: ["energy", "cardiovascular", "immunity"],
          stressLevel: 4,
          sleepHours: "5_to_7",
          dietType: "balanced",
          exerciseFrequency: "1_2_times",
          sunExposure: "less_15min",
          smoking: false,
          alcohol: "occasional",
          isUsingGlp1: false,
          medicalConditions: [],
          currentlyTakingSupplements: false,
        };
        storage.updateReport(report.id, {
          parsedData: JSON.stringify(simulatedParsedData),
          status: "PARSED",
        });
      }, 1000);
      
      res.json(report);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Generate Formula from Report ───────────────────────
  app.post("/api/formulas/generate", (req: Request, res: Response) => {
    try {
      const { userId, reportId } = req.body;
      const report = storage.getReport(reportId);
      if (!report) return res.status(404).json({ error: "Report not found" });
      if (!report.parsedData) return res.status(400).json({ error: "Report not yet parsed" });
      
      const formulaResult = generateFormula(report.parsedData);
      
      const formula = storage.createFormula({
        userId,
        reportId,
        items: JSON.stringify(formulaResult.items),
        packType: formulaResult.packType,
        totalPills: formulaResult.totalPills,
        amPack: formulaResult.amPack.length > 0 ? JSON.stringify(formulaResult.amPack) : null,
        pmPack: formulaResult.pmPack.length > 0 ? JSON.stringify(formulaResult.pmPack) : null,
        aiRawOutput: JSON.stringify(formulaResult),
        warnings: JSON.stringify(formulaResult.warnings),
        disclaimer: formulaResult.disclaimer,
      });
      
      res.json({ formula, pricing: calculatePricing(formulaResult.items, 1) });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Pricing ────────────────────────────────────────────
  app.post("/api/pricing/calculate", (req: Request, res: Response) => {
    try {
      const { formulaId, months } = req.body;
      const formula = storage.getFormula(formulaId);
      if (!formula) return res.status(404).json({ error: "Formula not found" });
      
      const items = JSON.parse(formula.items);
      const pricing = calculatePricing(items, months || 1);
      res.json(pricing);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Orders ─────────────────────────────────────────────
  app.post("/api/orders/create", (req: Request, res: Response) => {
    try {
      const { userId, formulaId, months } = req.body;
      const formula = storage.getFormula(formulaId);
      if (!formula) return res.status(404).json({ error: "Formula not found" });
      
      const items = JSON.parse(formula.items);
      const pricing = calculatePricing(items, months || 1);
      
      const order = storage.createOrder({
        userId,
        formulaId,
        status: "PENDING_PAYMENT",
        months: months || 1,
        discountPercent: pricing.discountPercent,
        subtotal: pricing.subtotal,
        aiFee: pricing.aiFee,
        packagingFee: pricing.packagingFee,
        totalPrice: pricing.totalPrice,
      });
      
      res.json(order);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Simulate payment
  app.post("/api/orders/:id/pay", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const order = storage.updateOrder(id, { status: "PENDING_REVIEW" });
      if (!order) return res.status(404).json({ error: "Order not found" });
      res.json(order);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Pharmacist Review ──────────────────────────────────
  app.get("/api/admin/orders/pending", (_req: Request, res: Response) => {
    try {
      const pending = storage.getPendingOrders();
      // Enrich with formula and user data
      const enriched = pending.map(order => {
        const formula = storage.getFormula(order.formulaId);
        const user = storage.getUser(order.userId);
        return { ...order, formula, user: user ? { id: user.id, name: user.name, email: user.email } : null };
      });
      res.json(enriched);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/admin/orders", (_req: Request, res: Response) => {
    try {
      const allOrders = storage.getAllOrders();
      const enriched = allOrders.map(order => {
        const formula = storage.getFormula(order.formulaId);
        const user = storage.getUser(order.userId);
        return { ...order, formula, user: user ? { id: user.id, name: user.name, email: user.email } : null };
      });
      res.json(enriched);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/admin/orders/:id/review", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { action, note, reviewedBy } = req.body;
      
      if (action !== "APPROVED" && action !== "REJECTED") {
        return res.status(400).json({ error: "Action must be APPROVED or REJECTED" });
      }
      
      const order = storage.updateOrder(id, {
        status: action,
        pharmacistNote: note || null,
        reviewedBy: reviewedBy || null,
      });
      
      if (!order) return res.status(404).json({ error: "Order not found" });
      res.json(order);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── Supplements Catalog ────────────────────────────────
  app.get("/api/supplements", (_req: Request, res: Response) => {
    try {
      res.json(storage.getAllSupplements());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ─── User Data ──────────────────────────────────────────
  app.get("/api/users/:id/reports", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      res.json(storage.getReportsByUser(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/users/:id/formulas", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      res.json(storage.getFormulasByUser(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/users/:id/orders", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      res.json(storage.getOrdersByUser(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/reports/:id", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const report = storage.getReport(id);
      if (!report) return res.status(404).json({ error: "Report not found" });
      res.json(report);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/formulas/:id", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const formula = storage.getFormula(id);
      if (!formula) return res.status(404).json({ error: "Formula not found" });
      res.json(formula);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });
}
