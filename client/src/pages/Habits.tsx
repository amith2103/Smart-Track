import { Layout } from "@/components/Layout";
import { CreateHabitDialog } from "@/components/CreateHabitDialog";
import { useHabits, useCheckInHabit, useDeleteHabit } from "@/hooks/use-habits";
import { Loader2, Flame, CalendarCheck, Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isSameDay, subDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

export default function Habits() {
  const { data: habits, isLoading } = useHabits();
  const checkIn = useCheckInHabit();
  const deleteHabit = useDeleteHabit();
  const { toast } = useToast();
  const today = new Date();

  const getLast7Days = () => {
    return Array.from({ length: 7 }).map((_, i) => subDays(today, 6 - i));
  };

  const isCheckedInOnDate = (habit: any, date: Date) => {
    return habit.checkins?.some((c: any) => isSameDay(new Date(c.checkinDate), date)) ?? false;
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
    if (!confirm("Are you sure you want to delete this habit? All history will be lost.")) return;
    try {
      await deleteHabit.mutateAsync(id);
      toast({ title: "Habit deleted", description: "The habit has been removed." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete habit.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="space-y-10 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-display font-bold">Habit Tracker</h1>
            <p className="text-muted-foreground mt-2 text-lg">Build consistency, one day at a time</p>
          </div>
          <CreateHabitDialog />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : habits?.length === 0 ? (
          <div className="text-center py-20 bg-muted/30 rounded-[2rem] border-2 border-dashed border-border">
            <Flame className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-30" />
            <h3 className="text-2xl font-bold mb-2">No habits yet</h3>
            <p className="text-muted-foreground mb-8">Start building your routine today.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {habits?.map((habit) => {
              const completedToday = isCheckedInOnDate(habit, today);
              const streak = calculateStreak(habit.checkins || []);

              return (
                <div 
                  key={habit.id}
                  className="bg-card border border-border rounded-[2rem] p-8 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="opacity-0 group-hover:opacity-100 h-10 w-10 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all"
                      onClick={() => handleDelete(habit.id)}
                      disabled={deleteHabit.isPending}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex items-center gap-6 flex-1">
                      <div className={cn(
                        "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-500",
                        completedToday ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 rotate-3" : "bg-muted text-muted-foreground"
                      )}>
                        <CalendarCheck className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className={cn(
                          "font-bold text-2xl transition-all duration-500 ease-in-out",
                          completedToday ? "text-muted-foreground/50 line-through decoration-primary decoration-2" : "text-foreground"
                        )}>{habit.name}</h3>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-sm font-bold">
                            <Flame className="w-4 h-4" />
                            {streak} day streak
                          </div>
                          {completedToday && (
                             <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold">
                               <CheckCircle2 className="w-4 h-4" />
                               Done for today
                             </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-8">
                      {/* Last 7 Days Visualization */}
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Last 7 Days</span>
                        <div className="flex gap-2">
                          {getLast7Days().map((date, i) => {
                            const checked = isCheckedInOnDate(habit, date);
                            const isToday = isSameDay(date, today);
                            return (
                              <div 
                                key={i}
                                title={format(date, "MMM d")}
                                className={cn(
                                  "w-3 h-10 rounded-full transition-all duration-500",
                                  checked ? "bg-primary shadow-[0_0_10px_rgba(139,92,246,0.3)]" : "bg-muted",
                                  isToday && !checked && "animate-pulse ring-2 ring-primary/20"
                                )}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <Button 
                        onClick={() => handleCheckIn(habit.id)}
                        disabled={completedToday || checkIn.isPending}
                        className={cn(
                          "min-w-[140px] h-14 rounded-2xl transition-all font-bold text-lg hover-elevate shadow-lg",
                          completedToday ? "bg-primary/10 text-primary hover:bg-primary/10 shadow-none border border-primary/20" : "shadow-primary/20"
                        )}
                        variant={completedToday ? "secondary" : "default"}
                      >
                        {completedToday ? "Completed" : "Check In"}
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

function calculateStreak(checkins: any[]): number {
  if (!checkins.length) return 0;
  const sortedDates = [...checkins]
    .map(c => new Date(c.checkinDate))
    .sort((a, b) => b.getTime() - a.getTime());
  let streak = 0;
  let current = new Date();
  current.setHours(0,0,0,0);
  const hasToday = sortedDates.some(d => isSameDay(d, current));
  if (!hasToday) {
     const yesterday = subDays(current, 1);
     const hasYesterday = sortedDates.some(d => isSameDay(d, yesterday));
     if (!hasYesterday) return 0;
     current = yesterday;
  }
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
