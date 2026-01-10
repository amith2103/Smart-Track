import { Layout } from "@/components/Layout";
import { CreateHabitDialog } from "@/components/CreateHabitDialog";
import { useHabits, useCheckInHabit, useDeleteHabit } from "@/hooks/use-habits";
import { Loader2, Flame, CalendarCheck, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isSameDay, subDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Habits() {
  const { data: habits, isLoading } = useHabits();
  const checkIn = useCheckInHabit();
  const deleteHabit = useDeleteHabit();
  const { toast } = useToast();
  const today = new Date();

  // Helper to visualize last 7 days check-ins
  const getLast7Days = () => {
    return Array.from({ length: 7 }).map((_, i) => subDays(today, 6 - i));
  };

  const isCheckedInOnDate = (habit: any, date: Date) => {
    return habit.checkins.some((c: any) => isSameDay(new Date(c.checkinDate), date));
  };

  const handleCheckIn = async (id: number) => {
    try {
      await checkIn.mutateAsync(id);
      toast({ title: "Check-in recorded!", description: "Keep up the streak!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to check in.", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this habit? All check-in history will be lost.")) return;
    try {
      await deleteHabit.mutateAsync(id);
      toast({ title: "Habit deleted", description: "The habit has been removed." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete habit.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Habit Tracker</h1>
            <p className="text-muted-foreground">Build consistency, one day at a time</p>
          </div>
          <CreateHabitDialog />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : habits?.length === 0 ? (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border border-dashed border-border">
            <Flame className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No habits yet</h3>
            <p className="text-muted-foreground mb-6">Start building your routine today.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {habits?.map((habit) => {
              const completedToday = isCheckedInOnDate(habit, today);
              const streak = calculateStreak(habit.checkins);

              return (
                <div 
                  key={habit.id}
                  className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "p-3 rounded-2xl transition-colors",
                        completedToday ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        <CalendarCheck className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{habit.name}</h3>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="opacity-0 group-hover:opacity-100 h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-all"
                            onClick={() => handleDelete(habit.id)}
                            disabled={deleteHabit.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Flame className="w-4 h-4 text-orange-500" fill="currentColor" />
                          <span className="font-medium text-foreground">{streak} day streak</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      {/* Last 7 Days Visualization */}
                      <div className="flex gap-1">
                        {getLast7Days().map((date, i) => {
                          const checked = isCheckedInOnDate(habit, date);
                          const isToday = isSameDay(date, today);
                          return (
                            <div 
                              key={i}
                              title={format(date, "MMM d")}
                              className={cn(
                                "w-2 h-8 rounded-full transition-all",
                                checked ? "bg-primary" : "bg-muted",
                                isToday && !checked && "animate-pulse bg-primary/30"
                              )}
                            />
                          );
                        })}
                      </div>

                      <Button 
                        onClick={() => handleCheckIn(habit.id)}
                        disabled={completedToday || checkIn.isPending}
                        className={cn(
                          "w-full md:w-auto rounded-xl transition-all",
                          completedToday ? "bg-primary/10 text-primary hover:bg-primary/10" : ""
                        )}
                        variant={completedToday ? "secondary" : "default"}
                      >
                        {completedToday ? "Completed Today" : "Check In"}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

// Simple streak calculator (consecutive days ending yesterday or today)
function calculateStreak(checkins: any[]): number {
  if (!checkins.length) return 0;
  
  // Sort checkins descending
  const sortedDates = [...checkins]
    .map(c => new Date(c.checkinDate))
    .sort((a, b) => b.getTime() - a.getTime());

  let streak = 0;
  let current = new Date();
  
  // Normalize current to start of day for comparison
  current.setHours(0,0,0,0);
  
  // Check if check-in exists for today
  const hasToday = sortedDates.some(d => isSameDay(d, current));
  if (!hasToday) {
     // If not today, check if yesterday exists to maintain streak
     const yesterday = subDays(current, 1);
     const hasYesterday = sortedDates.some(d => isSameDay(d, yesterday));
     if (!hasYesterday) return 0;
     
     // Start checking from yesterday
     current = yesterday;
  }

  // Iterate backwards day by day
  while (true) {
    const hasCheckin = sortedDates.some(d => isSameDay(d, current));
    if (hasCheckin) {
      streak++;
      current = subDays(current, 1);
    } else {
      break;
    }
  }
  
  return streak;
}
