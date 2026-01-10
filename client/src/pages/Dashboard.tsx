import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { DollarSign, CheckCircle2, Trophy, Loader2, ArrowRight, PieChart as PieIcon, BarChart3, Calendar } from "lucide-react";
import { useStats } from "@/hooks/use-stats";
import { useHabits, useCheckInHabit } from "@/hooks/use-habits";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { format, isSameDay } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const COLORS = ["#8B5CF6", "#EC4899", "#10B981", "#F59E0B", "#3B82F6"];
const HABIT_COLORS = ["#8B5CF6", "#e2e8f0"];

export default function Dashboard() {
  const [filterType, setFilterType] = useState<"month" | "date">("month");
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedHabitDate, setSelectedHabitDate] = useState(format(new Date(), "yyyy-MM-dd"));
  
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: habits, isLoading: habitsLoading } = useHabits();
  
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: [api.analytics.expenses.path, filterType, selectedMonth, selectedDate],
    queryFn: async () => {
      const url = new URL(window.location.origin + api.analytics.expenses.path);
      if (filterType === "month") {
        url.searchParams.append("month", selectedMonth);
      } else {
        url.searchParams.append("date", selectedDate);
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    }
  });

  const { data: habitAnalytics, isLoading: habitAnalyticsLoading } = useQuery({
    queryKey: [api.analytics.habits.path, selectedHabitDate],
    queryFn: async () => {
      const url = new URL(window.location.origin + api.analytics.habits.path);
      url.searchParams.append("date", selectedHabitDate);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch habit analytics");
      return res.json();
    }
  });

  const checkIn = useCheckInHabit();
  const { toast } = useToast();

  const today = new Date();

  const getHabitStatus = (habit: any) => {
    const isCompleted = habit.checkins?.some((checkin: any) => 
      isSameDay(new Date(checkin.checkinDate), new Date(selectedHabitDate))
    ) ?? false;
    return isCompleted;
  };

  const handleCheckIn = async (id: number) => {
    try {
      await checkIn.mutateAsync({ id, date: selectedHabitDate });
      toast({ title: "Great job!", description: "Habit checked in." });
    } catch (error) {
      toast({ title: "Error", description: "Could not check in.", variant: "destructive" });
    }
  };

  const habitDonutData = habitAnalytics ? [
    { name: "Completed", value: habitAnalytics.completedCount },
    { name: "Remaining", value: habitAnalytics.remainingCount },
  ] : [];

  return (
    <Layout>
      <div className="space-y-10 pb-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground">
              Hello, <span className="text-primary">User!</span> 👋
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Here's your overview for {format(today, "MMMM d, yyyy")}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-card border rounded-2xl px-4 h-12 shadow-sm">
              <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                <SelectTrigger className="w-[100px] border-none focus:ring-0 font-semibold p-0 h-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="month">Month</SelectItem>
                  <SelectItem value="date">Day</SelectItem>
                </SelectContent>
              </Select>
              <div className="w-[1px] h-6 bg-border mx-1" />
              {filterType === "month" ? (
                <input 
                  type="month" 
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm font-semibold p-0"
                />
              ) : (
                <input 
                  type="date" 
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm font-semibold p-0"
                />
              )}
            </div>
            <Link href="/expenses">
              <Button variant="default" className="rounded-2xl gap-2 hover-elevate px-6 h-12 shadow-lg shadow-primary/20">
                View All Expenses <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Spending"
            value={analytics ? `$${(analytics.totalSpent / 100).toFixed(2)}` : "$0.00"}
            icon={DollarSign}
            loading={analyticsLoading}
            className="hover-elevate border-primary/10 bg-gradient-to-br from-primary/5 to-transparent"
          />
          <StatCard
            title="Habits Completed"
            value={habitAnalytics ? `${habitAnalytics.completedCount}/${habitAnalytics.totalHabits}` : "0/0"}
            icon={CheckCircle2}
            loading={habitAnalyticsLoading}
            className="hover-elevate"
          />
          <StatCard
            title="Productivity Score"
            value={habitAnalytics && habitAnalytics.totalHabits > 0 
              ? `${Math.round((habitAnalytics.completedCount / habitAnalytics.totalHabits) * 100)}%` 
              : "0%"}
            icon={Trophy}
            loading={habitAnalyticsLoading}
            className="hover-elevate border-orange-500/10 bg-gradient-to-br from-orange-500/5 to-transparent"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="chart-container relative min-h-[400px]">
            {analyticsLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-sm z-10 rounded-3xl">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            )}
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <PieIcon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-xl">Spending by Category</h3>
            </div>
            <div className="h-[300px] w-full">
              {analytics?.categoryBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.categoryBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analytics.categoryBreakdown.map((_entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => `$${value.toFixed(2)}`}
                      contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                   <PieIcon className="w-12 h-12 mb-2" />
                   <p>No data for this period</p>
                </div>
              )}
            </div>
          </div>

          <div className="chart-container relative min-h-[400px]">
             {analyticsLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-sm z-10 rounded-3xl">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            )}
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-xl">Daily Spending</h3>
            </div>
            <div className="h-[300px] w-full">
              {analytics?.dailySpending.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailySpending}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                    <Tooltip 
                      cursor={{fill: '#f1f5f9'}}
                      formatter={(value: number) => `$${value.toFixed(2)}`}
                      contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="amount" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                   <BarChart3 className="w-12 h-12 mb-2" />
                   <p>No data for this period</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Habit Analytics & Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="chart-container relative min-h-[400px]">
            {habitAnalyticsLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-sm z-10 rounded-3xl">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            )}
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <PieIcon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-xl">Habit Completion</h3>
            </div>
            <div className="h-[300px] w-full">
              {habitAnalytics && habitAnalytics.totalHabits > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={habitDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {habitDonutData.map((_entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={HABIT_COLORS[index % HABIT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                   <PieIcon className="w-12 h-12 mb-2" />
                   <p>No habits tracked</p>
                </div>
              )}
            </div>
          </div>

          <div className="chart-container relative min-h-[400px]">
            {habitAnalyticsLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-sm z-10 rounded-3xl">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            )}
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-xl">Habit Trends</h3>
            </div>
            <div className="h-[300px] w-full">
              {habitAnalytics?.weeklyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={habitAnalytics.weeklyTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                    <Tooltip 
                      cursor={{fill: '#f1f5f9'}}
                      contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="completed" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                   <BarChart3 className="w-12 h-12 mb-2" />
                   <p>No activity data</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Things to do Section */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h2 className="text-2xl font-display font-bold">Things to do</h2>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 bg-card border rounded-2xl px-4 h-12 shadow-sm">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <input 
                  type="date" 
                  value={selectedHabitDate}
                  onChange={(e) => setSelectedHabitDate(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm font-semibold p-0"
                />
              </div>
              <Link href="/habits">
                <Button variant="ghost" className="text-primary hover:bg-primary/5 rounded-xl font-semibold">
                  Manage Habits
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {habitsLoading ? (
              <div className="col-span-full py-12 flex justify-center text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : habits?.length === 0 ? (
              <div className="col-span-full bg-muted/30 border border-dashed border-border rounded-3xl p-12 text-center">
                <p className="text-muted-foreground mb-4">No habits created yet.</p>
                <Link href="/habits">
                  <Button className="rounded-2xl">Create your first habit</Button>
                </Link>
              </div>
            ) : (
              habits?.map((habit) => {
                const completed = getHabitStatus(habit);
                return (
                  <div
                    key={habit.id}
                    className={cn(
                      "group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300",
                      completed
                        ? "bg-primary/5 border-primary/20 shadow-inner"
                        : "bg-card border-border hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className={cn(
                          "font-bold text-lg transition-all duration-500 ease-in-out",
                          completed ? "text-muted-foreground/50 line-through decoration-primary decoration-2" : "text-foreground"
                        )}>
                          {habit.name}
                        </h3>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Goal</p>
                      </div>
                      <button
                        onClick={() => !completed && handleCheckIn(habit.id)}
                        disabled={completed || checkIn.isPending}
                        className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 relative",
                          completed
                            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-100"
                            : "bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground hover:rotate-12 active:scale-90"
                        )}
                      >
                        {completed ? (
                          <CheckCircle2 className="w-6 h-6 animate-in zoom-in duration-300" />
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-current flex items-center justify-center">
                             <div className="w-2 h-2 rounded-full bg-current opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        )}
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
