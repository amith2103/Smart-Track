import { useState } from "react";
import { Layout } from "@/components/Layout";
import { AddExpenseDialog } from "@/components/AddExpenseDialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useExpenses, useDeleteExpense } from "@/hooks/use-expenses";
import { format } from "date-fns";
import { Loader2, Trash2, Calendar, Tag, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const CATEGORIES = ["All", "Food", "Transport", "Housing", "Utilities", "Entertainment", "Health", "Shopping", "Other"];

export default function Expenses() {
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [category, setCategory] = useState("All");
  
  const { data: expenses, isLoading } = useExpenses({ month, category });
  const deleteExpense = useDeleteExpense();
  const { toast } = useToast();

  const handleDelete = async (id: number) => {
    try {
      await deleteExpense.mutateAsync(id);
      toast({ title: "Deleted", description: "Expense removed successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete expense.", variant: "destructive" });
    }
  };

  const totalSpent = expenses?.reduce((acc, curr) => acc + curr.amount, 0) || 0;

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Expenses</h1>
            <p className="text-muted-foreground">Track your spending patterns</p>
          </div>
          <AddExpenseDialog />
        </div>

        {/* Filters Card */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Month
              </label>
              <Input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="rounded-xl border-border/50 bg-background"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Tag className="w-4 h-4" /> Category
              </label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="rounded-xl border-border/50 bg-background">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="bg-primary/5 rounded-xl p-4 flex flex-col items-end justify-center h-full border border-primary/10">
              <span className="text-xs font-semibold text-primary uppercase tracking-wider">Total Spent</span>
              <span className="text-2xl font-bold font-display text-primary">
                ${(totalSpent / 100).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Expenses List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-12 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : expenses?.length === 0 ? (
            <div className="text-center py-12 bg-muted/30 rounded-3xl border border-dashed border-border">
              <p className="text-muted-foreground">No expenses found for this period.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {expenses?.map((expense) => (
                <div 
                  key={expense.id}
                  className="group bg-card hover:bg-muted/30 border border-border rounded-xl p-4 flex items-center justify-between transition-all duration-200"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold">{expense.category}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{format(new Date(expense.date), "MMM d, yyyy")}</span>
                        {expense.note && (
                          <>
                            <span>•</span>
                            <span>{expense.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <span className="font-bold font-mono text-lg">
                      ${(expense.amount / 100).toFixed(2)}
                    </span>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-2xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Expense?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently remove this expense record.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDelete(expense.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
