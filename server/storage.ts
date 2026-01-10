
import { db } from "./db";
import {
  expenses, habits, habitCheckins,
  type Expense, type InsertExpense,
  type Habit, type InsertHabit,
  type HabitCheckin
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // Expenses
  getExpenses(month?: string, category?: string): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  
  // Habits
  getHabits(): Promise<(Habit & { checkins: HabitCheckin[] })[]>;
  createHabit(habit: InsertHabit): Promise<Habit>;
  checkinHabit(habitId: number): Promise<HabitCheckin>;
  getHabit(id: number): Promise<Habit | undefined>;
  deleteHabit(id: number): Promise<void>;
  
  // Stats
  getStats(): Promise<{ monthTotal: number; todayHabitsCompleted: number; totalHabits: number }>;
}

export class DatabaseStorage implements IStorage {
  async getExpenses(month?: string, category?: string): Promise<Expense[]> {
    let query = db.select().from(expenses).orderBy(desc(expenses.date));
    const conditions = [];

    if (month) {
      // month is YYYY-MM
      const startDate = new Date(`${month}-01`);
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
      conditions.push(gte(expenses.date, startDate));
      conditions.push(lte(expenses.date, endDate));
    }

    if (category) {
      conditions.push(eq(expenses.category, category));
    }

    if (conditions.length > 0) {
      // @ts-ignore - simple condition combining
      query = query.where(and(...conditions));
    }

    return await query;
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(expense).returning();
    return newExpense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getHabits(): Promise<(Habit & { checkins: HabitCheckin[] })[]> {
    return await db.query.habits.findMany({
      with: {
        checkins: true,
      },
    });
  }

  async createHabit(habit: InsertHabit): Promise<Habit> {
    const [newHabit] = await db.insert(habits).values(habit).returning();
    return newHabit;
  }

  async getHabit(id: number): Promise<Habit | undefined> {
    return await db.query.habits.findFirst({
      where: eq(habits.id, id),
    });
  }

  async deleteHabit(id: number): Promise<void> {
    await db.delete(habitCheckins).where(eq(habitCheckins.habitId, id));
    await db.delete(habits).where(eq(habits.id, id));
  }

  async checkinHabit(habitId: number): Promise<HabitCheckin> {
    const [checkin] = await db.insert(habitCheckins).values({
      habitId,
      checkinDate: new Date(),
    }).returning();
    return checkin;
  }

  async getStats(): Promise<{ monthTotal: number; todayHabitsCompleted: number; totalHabits: number }> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    const endOfDay = new Date(now.setHours(23, 59, 59, 999));

    // Calculate month total expenses
    const [expenseResult] = await db
      .select({ total: sql<number>`sum(${expenses.amount})` })
      .from(expenses)
      .where(and(gte(expenses.date, startOfMonth), lte(expenses.date, endOfMonth)));

    const monthTotal = Number(expenseResult?.total || 0);

    // Get all habits
    const allHabits = await this.getHabits();
    const totalHabits = allHabits.length;

    // Count habits completed today
    let todayHabitsCompleted = 0;
    for (const habit of allHabits) {
      const checkedInToday = habit.checkins.some(c => {
        const d = new Date(c.checkinDate);
        return d >= startOfDay && d <= endOfDay;
      });
      if (checkedInToday) todayHabitsCompleted++;
    }

    return {
      monthTotal,
      todayHabitsCompleted,
      totalHabits,
    };
  }
}

export const storage = new DatabaseStorage();
