## Packages
date-fns | Date formatting and manipulation
recharts | Charts for visualization of spending trends
framer-motion | Smooth animations for page transitions and interactions

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["var(--font-display)"],
  body: ["var(--font-body)"],
}
Expense amounts are stored in cents (integer) but displayed as dollars.
Habit check-ins are tracked by date; backend handles "is today" logic but frontend should optimistic update.
