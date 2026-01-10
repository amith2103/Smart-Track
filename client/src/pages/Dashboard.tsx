import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { DollarSign, CheckCircle2, Trophy, Loader2, ArrowRight } from "lucide-react";
import { useStats } from "@/hooks/use-stats";
import { useHabits, useCheckInHabit } from "@/hooks/use-habits";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { format, isSameDay } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: habits, isLoading: habitsLoading } = useHabits();
  const checkIn = useCheckInHabit();
  const { toast } = useToast();

  const today = new Date();

  // Filter habits to show only active ones or simply all for MVP
  // Check if completed today
  const getHabitStatus = (habit: any) => {
    const isCompleted = habit.checkins.some((checkin: any) => 
      isSameDay(new Date(checkin.checkinDate), today)
    );
    return isCompleted;
  };

  const handleCheckIn = async (id: number) => {
    try {
      await checkIn.mutateAsync(id);
      toast({ title: "Great job!", description: "Habit checked in for today." });
    } catch (error) {
      toast({ title: "Error", description: "Could not check in.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground">
              Hello, User! <span className="text-2xl ml-2">👋</span>
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Here's your overview for {format(today, "MMMM d, yyyy")}
            </p>
          </div>
          <Link href="/expenses" className="hidden md:block">
            <Button variant="outline" className="rounded-xl gap-2 hover:bg-muted/50">
              View All Expenses <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Monthly Spending"
            value={stats ? `$${(stats.monthTotal / 100).toFixed(2)}` : "$0.00"}
            icon={DollarSign}
            loading={statsLoading}
            className="border-primary/20 bg-primary/5"
          />
          <StatCard
            title="Habits Completed"
            value={stats ? `${stats.todayHabitsCompleted}/${stats.totalHabits}` : "0/0"}
            icon={CheckCircle2}
            loading={statsLoading}
          />
          <StatCard
            title="Productivity Score"
            value={stats && stats.totalHabits > 0 
              ? `${Math.round((stats.todayHabitsCompleted / stats.totalHabits) * 100)}%` 
              : "0%"}
            icon={Trophy}
            loading={statsLoading}
          />
        </div>

        {/* Today's Habits Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-display font-bold">Today's Habits</h2>
            <Link href="/habits">
              <Button variant="ghost" className="text-primary hover:text-primary/80 hover:bg-primary/5">
                Manage Habits
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {habitsLoading ? (
              <div className="col-span-full py-12 flex justify-center text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : habits?.length === 0 ? (
              <div className="col-span-full bg-muted/30 border border-dashed border-border rounded-3xl p-12 text-center">
                <p className="text-muted-foreground mb-4">No habits created yet.</p>
                <Link href="/habits">
                  <Button className="rounded-xl">Create your first habit</Button>
                </Link>
              </div>
            ) : (
              habits?.map((habit) => {
                const completed = getHabitStatus(habit);
                return (
                  <div
                    key={habit.id}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border p-5 transition-all duration-300",
                      completed
                        ? "bg-primary/5 border-primary/20"
                        : "bg-card border-border hover:border-primary/50 hover:shadow-lg"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className={cn(
                        "font-semibold text-lg transition-colors",
                        completed ? "text-primary line-through opacity-70" : "text-foreground"
                      )}>
                        {habit.name}
                      </h3>
                      <button
                        onClick={() => !completed && handleCheckIn(habit.id)}
                        disabled={completed || checkIn.isPending}
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                          completed
                            ? "bg-primary text-primary-foreground cursor-default"
                            : "bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground active:scale-95"
                        )}
                      >
                        {completed ? <CheckCircle2 className="w-6 h-6" /> : <div className="w-5 h-5 rounded-full border-2 border-current" />}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
