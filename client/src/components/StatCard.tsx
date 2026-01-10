import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  className?: string;
  loading?: boolean;
}

export function StatCard({ title, value, icon: Icon, trend, className, loading }: StatCardProps) {
  return (
    <div className={cn(
      "bg-card rounded-3xl p-6 border border-border/50 shadow-sm relative overflow-hidden group hover:shadow-md transition-all duration-300",
      className
    )}>
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110 duration-500" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="p-2.5 bg-primary/10 rounded-xl text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
            <Icon className="w-5 h-5" />
          </div>
        </div>
        
        {loading ? (
          <div className="h-8 w-32 bg-muted animate-pulse rounded-lg" />
        ) : (
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-bold font-display tracking-tight">{value}</h3>
            {trend && <span className="text-xs font-medium text-emerald-500">{trend}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
