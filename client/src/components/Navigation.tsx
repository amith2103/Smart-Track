import { Link, useLocation } from "wouter";
import { LayoutDashboard, Wallet, CheckSquare, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/expenses", label: "Expenses", icon: Wallet },
    { href: "/habits", label: "Habits", icon: CheckSquare },
  ];

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-t border-border md:hidden safe-area-bottom">
        <div className="flex justify-around items-center p-2">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className={cn(
              "flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-200 w-full gap-1",
              location === item.href 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-foreground active:scale-95"
            )}>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 border-r border-border bg-card/50 backdrop-blur-sm p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-display font-bold text-xl tracking-tight text-foreground">
            LifeTracker
          </h1>
        </div>

        <nav className="space-y-2 flex-1">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
              location === item.href
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}>
              <item.icon className={cn(
                "w-5 h-5 transition-transform duration-200",
                location !== item.href && "group-hover:scale-110"
              )} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 bg-muted/50 rounded-2xl border border-border/50">
          <p className="text-xs text-muted-foreground font-medium text-center">
            "Small steps every day."
          </p>
        </div>
      </aside>
    </>
  );
}
