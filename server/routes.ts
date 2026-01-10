
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Expenses
  app.get(api.expenses.list.path, async (req, res) => {
    const { month, category } = req.query;
    const expenses = await storage.getExpenses(month as string, category as string);
    res.json(expenses);
  });

  app.post(api.expenses.create.path, async (req, res) => {
    try {
      const input = api.expenses.create.input.parse(req.body);
      const expense = await storage.createExpense(input);
      res.status(201).json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.expenses.delete.path, async (req, res) => {
    await storage.deleteExpense(Number(req.params.id));
    res.status(204).end();
  });

  // Habits
  app.get(api.habits.list.path, async (req, res) => {
    const habits = await storage.getHabits();
    res.json(habits);
  });

  app.post(api.habits.create.path, async (req, res) => {
    try {
      const input = api.habits.create.input.parse(req.body);
      const habit = await storage.createHabit(input);
      res.status(201).json(habit);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.post(api.habits.checkin.path, async (req, res) => {
    const habitId = Number(req.params.id);
    const habit = await storage.getHabit(habitId);
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }
    
    // Check if already checked in today?
    // For MVP, just allow checkin. Storage logs logic checks logic if needed, 
    // but schema allows multiple. We'll just append.
    const checkin = await storage.checkinHabit(habitId);
    res.status(201).json(checkin);
  });

  app.delete(api.habits.delete.path, async (req, res) => {
    await storage.deleteHabit(Number(req.params.id));
    res.status(204).end();
  });

  // Stats
  app.get(api.stats.get.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // Analytics
  app.get(api.analytics.expenses.path, async (req, res) => {
    try {
      const query = api.analytics.expenses.input.parse(req.query);
      const analytics = await storage.getExpenseAnalytics(query);
      res.json(analytics);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid query parameters" });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.analytics.habits.path, async (req, res) => {
    try {
      const query = api.analytics.habits.input.parse(req.query);
      const analytics = await storage.getHabitAnalytics(query.date);
      res.json(analytics);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid date parameter" });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  return httpServer;
}

// Seed function
async function seedDatabase() {
  const habits = await storage.getHabits();
  if (habits.length === 0) {
    await storage.createHabit({ name: "Drinking at least 3-4 Liters of water" });
    await storage.createHabit({ name: "30 minutes Meditation" });
    await storage.createHabit({ name: "Coding for 2-3 Hours" });
    await storage.createHabit({ name: "Exercise" });
    
    await storage.createExpense({ 
      amount: 1500, // $15.00
      category: "Food", 
      note: "Lunch",
      date: new Date()
    });
    await storage.createExpense({ 
      amount: 5000, // $50.00
      category: "Transport", 
      note: "Gas",
      date: new Date()
    });
  }
}

// Run seed
seedDatabase().catch(console.error);
