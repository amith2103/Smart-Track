
import { z } from 'zod';
import { insertExpenseSchema, insertHabitSchema, insertCheckinSchema, expenses, habits, habitCheckins } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  expenses: {
    list: {
      method: 'GET' as const,
      path: '/api/expenses',
      input: z.object({
        month: z.string().optional(), // YYYY-MM
        category: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof expenses.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/expenses',
      input: insertExpenseSchema,
      responses: {
        201: z.custom<typeof expenses.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/expenses/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  habits: {
    list: {
      method: 'GET' as const,
      path: '/api/habits',
      responses: {
        200: z.array(z.custom<typeof habits.$inferSelect & { checkins: typeof habitCheckins.$inferSelect[] }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/habits',
      input: insertHabitSchema,
      responses: {
        201: z.custom<typeof habits.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    checkin: {
      method: 'POST' as const,
      path: '/api/habits/:id/checkin',
      responses: {
        201: z.custom<typeof habitCheckins.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/habits/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          monthTotal: z.number(),
          todayHabitsCompleted: z.number(),
          totalHabits: z.number(),
        }),
      },
    },
  },
  analytics: {
    expenses: {
      method: 'GET' as const,
      path: '/api/analytics/expenses',
      input: z.object({
        month: z.string().optional(), // YYYY-MM
        date: z.string().optional(),  // YYYY-MM-DD
        category: z.string().optional(),
      }),
      responses: {
        200: z.object({
          totalSpent: z.number(),
          categoryBreakdown: z.array(z.object({
            name: z.string(),
            value: z.number(),
          })),
          dailySpending: z.array(z.object({
            day: z.string(),
            amount: z.number(),
          })),
        }),
      },
    },
    habits: {
      method: 'GET' as const,
      path: '/api/analytics/habits',
      input: z.object({
        date: z.string(), // YYYY-MM-DD
      }),
      responses: {
        200: z.object({
          date: z.string(),
          totalHabits: z.number(),
          completedCount: z.number(),
          remainingCount: z.number(),
          weeklyTrend: z.array(z.object({
            day: z.string(),
            completed: z.number(),
          })),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
