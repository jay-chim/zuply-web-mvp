import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import {
  users, healthReports, formulas, supplements, orders,
  type User, type InsertUser,
  type HealthReport, type InsertHealthReport,
  type Formula, type InsertFormula,
  type Supplement, type InsertSupplement,
  type Order, type InsertOrder,
} from "@shared/schema";

const sqlite = new Database("zuply.db");
sqlite.pragma("journal_mode = WAL");
export const db = drizzle(sqlite);

export interface IStorage {
  // Users
  getUser(id: number): User | undefined;
  getUserByEmail(email: string): User | undefined;
  createUser(user: InsertUser): User;
  
  // Health Reports
  getReport(id: number): HealthReport | undefined;
  getReportsByUser(userId: number): HealthReport[];
  createReport(report: InsertHealthReport): HealthReport;
  updateReport(id: number, data: Partial<HealthReport>): HealthReport | undefined;
  
  // Formulas
  getFormula(id: number): Formula | undefined;
  getFormulasByUser(userId: number): Formula[];
  createFormula(formula: InsertFormula): Formula;
  
  // Supplements
  getAllSupplements(): Supplement[];
  getSupplement(id: number): Supplement | undefined;
  createSupplement(supplement: InsertSupplement): Supplement;
  
  // Orders
  getOrder(id: number): Order | undefined;
  getOrdersByUser(userId: number): Order[];
  getAllOrders(): Order[];
  getPendingOrders(): Order[];
  createOrder(order: InsertOrder): Order;
  updateOrder(id: number, data: Partial<Order>): Order | undefined;
}

export class DatabaseStorage implements IStorage {
  // Users
  getUser(id: number) {
    return db.select().from(users).where(eq(users.id, id)).get();
  }
  getUserByEmail(email: string) {
    return db.select().from(users).where(eq(users.email, email)).get();
  }
  createUser(user: InsertUser) {
    return db.insert(users).values({ ...user, createdAt: new Date().toISOString() }).returning().get();
  }
  
  // Health Reports
  getReport(id: number) {
    return db.select().from(healthReports).where(eq(healthReports.id, id)).get();
  }
  getReportsByUser(userId: number) {
    return db.select().from(healthReports).where(eq(healthReports.userId, userId)).all();
  }
  createReport(report: InsertHealthReport) {
    return db.insert(healthReports).values({ ...report, createdAt: new Date().toISOString() }).returning().get();
  }
  updateReport(id: number, data: Partial<HealthReport>) {
    return db.update(healthReports).set(data).where(eq(healthReports.id, id)).returning().get();
  }
  
  // Formulas
  getFormula(id: number) {
    return db.select().from(formulas).where(eq(formulas.id, id)).get();
  }
  getFormulasByUser(userId: number) {
    return db.select().from(formulas).where(eq(formulas.userId, userId)).all();
  }
  createFormula(formula: InsertFormula) {
    return db.insert(formulas).values({ ...formula, createdAt: new Date().toISOString() }).returning().get();
  }
  
  // Supplements
  getAllSupplements() {
    return db.select().from(supplements).all();
  }
  getSupplement(id: number) {
    return db.select().from(supplements).where(eq(supplements.id, id)).get();
  }
  createSupplement(supplement: InsertSupplement) {
    return db.insert(supplements).values(supplement).returning().get();
  }
  
  // Orders
  getOrder(id: number) {
    return db.select().from(orders).where(eq(orders.id, id)).get();
  }
  getOrdersByUser(userId: number) {
    return db.select().from(orders).where(eq(orders.userId, userId)).all();
  }
  getAllOrders() {
    return db.select().from(orders).all();
  }
  getPendingOrders() {
    return db.select().from(orders).where(eq(orders.status, "PENDING_REVIEW")).all();
  }
  createOrder(order: InsertOrder) {
    return db.insert(orders).values({ ...order, createdAt: new Date().toISOString() }).returning().get();
  }
  updateOrder(id: number, data: Partial<Order>) {
    return db.update(orders).set(data).where(eq(orders.id, id)).returning().get();
  }
}

export const storage = new DatabaseStorage();
