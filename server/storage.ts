
import { db } from "./db";
import {
  expenses, habits, habitCheckins,
  type Expense, type InsertExpense,
  type Habit, type InsertHabit,
  type HabitCheckin
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { format, startOfDay as fnsStartOfDay, endOfDay as fnsEndOfDay, subDays } from "date-fns";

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

  // Analytics
  getExpenseAnalytics(params: { month?: string; date?: string; category?: string }): Promise<{
    totalSpent: number;
    categoryBreakdown: { name: string; value: number }[];
    dailySpending: { day: string; amount: number }[];
  }>;

  getHabitAnalytics(date: string): Promise<{
    date: string;
    totalHabits: number;
    completedCount: number;
    remainingCount: number;
    weeklyTrend: { day: string; completed: number }[];
  }>;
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

  async checkinHabit(habitId: number, date?: Date): Promise<HabitCheckin> {
    const [checkin] = await db.insert(habitCheckins).values({
      habitId,
      checkinDate: date || new Date(),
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

  async getExpenseAnalytics(params: { month?: string; date?: string; category?: string }): Promise<{
    totalSpent: number;
    categoryBreakdown: { name: string; value: number }[];
    dailySpending: { day: string; amount: number }[];
  }> {
    const conditions = [];

    if (params.date) {
      const targetDate = new Date(params.date);
      conditions.push(gte(expenses.date, fnsStartOfDay(targetDate)));
      conditions.push(lte(expenses.date, fnsEndOfDay(targetDate)));
    } else if (params.month) {
      const startDate = new Date(`${params.month}-01`);
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(gte(expenses.date, startDate));
      conditions.push(lte(expenses.date, endDate));
    }

    if (params.category) {
      conditions.push(eq(expenses.category, params.category));
    }

    const filteredExpenses = await db.select().from(expenses).where(and(...conditions));

    const totalSpent = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Category breakdown
    const categoryMap = new Map<string, number>();
    filteredExpenses.forEach(e => {
      categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + e.amount);
    });
    const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, value]) => ({
      name,
      value: value / 100
    }));

    // Daily spending
    const dailyMap = new Map<string, number>();
    filteredExpenses.forEach(e => {
      const dayStr = format(e.date, "MMM d");
      dailyMap.set(dayStr, (dailyMap.get(dayStr) || 0) + e.amount);
    });
    
    // Sort daily spending by date
    const dailySpending = Array.from(dailyMap.entries())
      .map(([day, amount]) => ({ day, amount: amount / 100 }))
      .sort((a, b) => {
         const dateA = new Date(filteredExpenses.find(e => format(e.date, "MMM d") === a.day)?.date || 0);
         const dateB = new Date(filteredExpenses.find(e => format(e.date, "MMM d") === b.day)?.date || 0);
         return dateA.getTime() - dateB.getTime();
      });

    return {
      totalSpent,
      categoryBreakdown,
      dailySpending
    };
  }

  async getHabitAnalytics(dateStr: string): Promise<{
    date: string;
    totalHabits: number;
    completedCount: number;
    remainingCount: number;
    weeklyTrend: { day: string; completed: number }[];
  }> {
    const selectedDate = new Date(dateStr);
    const startOfSelected = fnsStartOfDay(selectedDate);
    const endOfSelected = fnsEndOfDay(selectedDate);

    const allHabits = await this.getHabits();
    const totalHabits = allHabits.length;

    let completedCount = 0;
    for (const habit of allHabits) {
      const isCompleted = habit.checkins.some(c => {
        const d = new Date(c.checkinDate);
        return d >= startOfSelected && d <= endOfSelected;
      });
      if (isCompleted) completedCount++;
    }

    const remainingCount = totalHabits - completedCount;

    // Weekly trend (last 7 days including selected date)
    const weeklyTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(selectedDate, i);
      const startD = fnsStartOfDay(d);
      const endD = fnsEndOfDay(d);
      
      let dayCompleted = 0;
      for (const habit of allHabits) {
        if (habit.checkins.some(c => {
          const cd = new Date(c.checkinDate);
          return cd >= startD && cd <= endD;
        })) {
          dayCompleted++;
        }
      }
      
      weeklyTrend.push({
        day: format(d, "EEE"),
        completed: dayCompleted
      });
    }

    return {
      date: dateStr,
      totalHabits,
      completedCount,
      remainingCount,
      weeklyTrend
    };
  }
}

export const storage = new DatabaseStorage();
