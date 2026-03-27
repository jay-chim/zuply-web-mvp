import { sqliteTable, text, integer, real } from "drizzle-orm/better-sqlite3";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Users ─────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  password: text("password").notNull(),
  role: text("role", { enum: ["USER", "PHARMACIST", "ADMIN"] }).notNull().default("USER"),
  createdAt: text("created_at").notNull().default(""),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ─── Health Reports ────────────────────────────────────────
export const healthReports = sqliteTable("health_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  source: text("source", { enum: ["FILE", "QUESTIONNAIRE"] }).notNull(),
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  questionnaireData: text("questionnaire_data"), // JSON string
  parsedData: text("parsed_data"), // JSON string - standardized health data
  status: text("status", { enum: ["UPLOADED", "PARSING", "PARSED", "FAILED"] }).notNull().default("UPLOADED"),
  createdAt: text("created_at").notNull().default(""),
});

export const insertHealthReportSchema = createInsertSchema(healthReports).omit({ id: true, createdAt: true });
export type InsertHealthReport = z.infer<typeof insertHealthReportSchema>;
export type HealthReport = typeof healthReports.$inferSelect;

// ─── Formulas (AI-generated supplement plans) ──────────────
export const formulas = sqliteTable("formulas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  reportId: integer("report_id").notNull(),
  items: text("items").notNull(), // JSON array of supplement items
  packType: text("pack_type", { enum: ["SINGLE", "DOUBLE"] }).notNull(),
  totalPills: integer("total_pills").notNull(),
  amPack: text("am_pack"), // JSON array for AM pack items
  pmPack: text("pm_pack"), // JSON array for PM pack items
  aiRawOutput: text("ai_raw_output"),
  warnings: text("warnings"), // JSON array of warning strings
  disclaimer: text("disclaimer"),
  createdAt: text("created_at").notNull().default(""),
});

export const insertFormulaSchema = createInsertSchema(formulas).omit({ id: true, createdAt: true });
export type InsertFormula = z.infer<typeof insertFormulaSchema>;
export type Formula = typeof formulas.$inferSelect;

// ─── Supplements (product catalog) ─────────────────────────
export const supplements = sqliteTable("supplements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  nameZh: text("name_zh").notNull(),
  category: text("category").notNull(), // e.g. "vitamin", "mineral", "omega", "probiotic"
  solubility: text("solubility", { enum: ["WATER", "FAT", "NEUTRAL"] }).notNull(),
  timing: text("timing", { enum: ["AM", "PM", "ANY"] }).notNull().default("ANY"),
  tierPrice: text("tier_price").notNull(), // JSON: { basic: 1.2, advanced: 1.8, premium: 4.0, flagship: 5.8 }
  defaultTier: text("default_tier", { enum: ["basic", "advanced", "premium", "flagship"] }).notNull().default("basic"),
  description: text("description"),
  descriptionZh: text("description_zh"),
  antagonists: text("antagonists"), // JSON array of supplement IDs that conflict
  madeInJapan: integer("made_in_japan", { mode: "boolean" }).notNull().default(false),
});

export const insertSupplementSchema = createInsertSchema(supplements).omit({ id: true });
export type InsertSupplement = z.infer<typeof insertSupplementSchema>;
export type Supplement = typeof supplements.$inferSelect;

// ─── Orders ────────────────────────────────────────────────
export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  formulaId: integer("formula_id").notNull(),
  status: text("status", { enum: ["PENDING_PAYMENT", "PAID", "PENDING_REVIEW", "APPROVED", "REJECTED", "SHIPPED"] }).notNull().default("PENDING_PAYMENT"),
  months: integer("months").notNull().default(1), // 1, 2, or 3
  discountPercent: integer("discount_percent").notNull().default(0), // 0, 10, 15
  subtotal: real("subtotal").notNull(),
  aiFee: real("ai_fee").notNull(), // $3/day * 30 * months
  packagingFee: real("packaging_fee").notNull(), // $1/day * 30 * months
  totalPrice: real("total_price").notNull(),
  stripeSessionId: text("stripe_session_id"),
  pharmacistNote: text("pharmacist_note"),
  reviewedBy: integer("reviewed_by"),
  createdAt: text("created_at").notNull().default(""),
});

export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// ─── Questionnaire Schema (for validation) ─────────────────
export const questionnaireSchema = z.object({
  // Section 1: Basic Info
  age: z.number().min(18).max(100),
  sex: z.enum(["male", "female", "other", "prefer_not_to_say"]),
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(30).max(300),
  isPregnant: z.boolean().optional(),
  isBreastfeeding: z.boolean().optional(),
  
  // Section 2: Health Goals
  healthGoals: z.array(z.string()).min(1).max(3),
  symptoms: z.array(z.string()).optional(),
  stressLevel: z.number().min(1).max(5),
  sleepHours: z.enum(["less_than_5", "5_to_7", "7_to_9", "more_than_9"]),
  sleepIssues: z.array(z.string()).optional(),
  
  // Section 3: Lifestyle
  dietType: z.enum(["balanced", "vegetarian", "vegan", "low_carb", "keto", "other"]),
  exerciseFrequency: z.enum(["none", "1_2_times", "3_4_times", "daily"]),
  sunExposure: z.enum(["less_15min", "15_30min", "more_30min"]),
  smoking: z.boolean(),
  alcohol: z.enum(["none", "occasional", "regular", "heavy"]),
  dietaryDeficiencies: z.array(z.string()).optional(),
  
  // Section 4: Medical
  isUsingGlp1: z.boolean(),
  glp1Details: z.object({
    medication: z.string(),
    duration: z.string(),
    sideEffects: z.array(z.string()),
  }).optional(),
  medicalConditions: z.array(z.string()).optional(),
  currentMedications: z.string().optional(),
  
  // Section 5: Current Supplements
  currentlyTakingSupplements: z.boolean(),
  currentSupplements: z.array(z.string()).optional(),
  
  // Open-ended
  additionalContext: z.string().optional(),
});

export type QuestionnaireData = z.infer<typeof questionnaireSchema>;
