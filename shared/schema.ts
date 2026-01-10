
import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  amount: integer("amount").notNull(), // Stored in cents
  category: text("category").notNull(),
  note: text("note"),
  date: timestamp("date").notNull().defaultNow(),
});

export const habits = pgTable("habits", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const habitCheckins = pgTable("habit_checkins", {
  id: serial("id").primaryKey(),
  habitId: integer("habit_id").notNull(),
  checkinDate: timestamp("checkin_date").notNull().defaultNow(),
});

export const habitsRelations = relations(habits, ({ many }) => ({
  checkins: many(habitCheckins),
}));

export const habitCheckinsRelations = relations(habitCheckins, ({ one }) => ({
  habit: one(habits, {
    fields: [habitCheckins.habitId],
    references: [habits.id],
  }),
}));

// Insert schemas
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, date: true }).extend({
  amount: z.coerce.number().min(1, "Amount must be positive"),
  date: z.coerce.date().optional(), // Allow manual date override
});

export const insertHabitSchema = createInsertSchema(habits).omit({ id: true, createdAt: true });

export const insertCheckinSchema = createInsertSchema(habitCheckins).omit({ id: true, checkinDate: true });

// Types
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Habit = typeof habits.$inferSelect;
export type InsertHabit = z.infer<typeof insertHabitSchema>;
export type HabitCheckin = typeof habitCheckins.$inferSelect;
export type InsertCheckin = z.infer<typeof insertCheckinSchema>;
