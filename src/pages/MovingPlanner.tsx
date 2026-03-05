import { useSubscription } from "@/hooks/useSubscription";
import ProGateBanner from "@/components/ProGateBanner";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Truck, Sparkles, RefreshCw } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import type { Tables } from "@/integrations/supabase/types";

type MovingTask = Tables<"moving_tasks">;

// Timeline bucket labels ordered by days_before_move
const categoryLabels: Record<string, string> = {
  before_move: "Before Move",
  moving_day: "Moving Day",
  after_move: "After Move",
  utilities: "Utilities",
  address_change: "Address Changes",
  general: "General",
};

const MovingPlanner = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const [tasks, setTasks] = useState<MovingTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [moveDate, setMoveDate] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const fetchTasks = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("moving_tasks")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order");
    setTasks(data || []);
  };

  useEffect(() => { fetchTasks(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isPro) {
    return (
      <AppShell>
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <Truck className="text-primary" size={24} /> Moving Planner
          </h1>
          <p className="text-muted-foreground mt-1">AI-powered moving checklist &amp; cost estimator</p>
        </div>
        <ProGateBanner message="Pro feature — upgrade to access your AI-powered moving checklist and cost estimator." />
      </AppShell>
    );
  }

  const generateChecklist = async () => {
    if (!moveDate) { toast({ title: "Please set a move date" }); return; }
    setLoading(true);
    setGenerateError(null);
    try {
      const { data, error } = await supabase.functions.invoke("moving-checklist", {
        body: { moveDate, currentAddress, newAddress },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.estimated_cost) setEstimatedCost(data.estimated_cost);

      if (user && data?.tasks?.length) {
        const inserts = (data.tasks as any[]).map((t, i) => ({
          user_id: user.id,
          title: t.title,
          category: t.category,
          sort_order: i,
          due_date: moveDate
            ? new Date(
                new Date(moveDate).getTime() - t.days_before_move * 86400000,
              ).toISOString().split("T")[0]
            : null,
        }));
        await supabase.from("moving_tasks").insert(inserts);
        await fetchTasks();
        setShowForm(false);
      }
      toast({ title: "Checklist generated!" });
    } catch (e: any) {
      const msg = e?.message || "Something went wrong. Please try again.";
      setGenerateError(msg);
      toast({ title: "Error generating checklist", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (id: string, completed: boolean) => {
    await supabase.from("moving_tasks").update({ is_completed: completed }).eq("id", id);
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, is_completed: completed } : t)));
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const showGenerateForm = tasks.length === 0 || showForm;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Truck className="text-primary" size={24} /> Moving Planner
        </h1>
        <p className="text-muted-foreground mt-1">AI-powered moving checklist &amp; cost estimator</p>
      </div>

      {/* Generate form — shown when no tasks exist or user asks to regenerate */}
      {showGenerateForm && (
        <Card className="p-6 mb-6">
          <h2 className="font-display font-semibold text-foreground mb-3">
            {tasks.length > 0 ? "Regenerate Checklist" : "Generate Your Moving Checklist"}
          </h2>
          <div className="space-y-3">
            <Input
              type="date"
              value={moveDate}
              onChange={(e) => setMoveDate(e.target.value)}
              placeholder="Move date"
            />
            <Input
              placeholder="Current address (optional)"
              value={currentAddress}
              onChange={(e) => setCurrentAddress(e.target.value)}
            />
            <Input
              placeholder="New address (optional)"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
            />

            {generateError && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {generateError}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                onClick={generateChecklist}
                disabled={loading}
                className="flex-1 bg-gradient-primary text-primary-foreground"
              >
                {loading ? (
                  <Loader2 className="animate-spin mr-2" size={16} />
                ) : (
                  <Sparkles size={16} className="mr-2" />
                )}
                {loading ? "Generating…" : "Generate AI Checklist"}
              </Button>
              {tasks.length > 0 && (
                <Button variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {tasks.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {completedCount}/{tasks.length} completed
            </p>
            <div className="flex items-center gap-3">
              {estimatedCost != null && (
                <p className="text-sm font-semibold text-primary">
                  Est. cost: ${estimatedCost.toLocaleString()}
                </p>
              )}
              {!showForm && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-muted-foreground"
                  onClick={() => setShowForm(true)}
                >
                  <RefreshCw size={13} className="mr-1" /> Regenerate
                </Button>
              )}
            </div>
          </div>

          <div className="w-full h-2 bg-muted rounded-full mb-6">
            <div
              className="h-2 bg-gradient-primary rounded-full transition-all"
              style={{ width: `${(completedCount / tasks.length) * 100}%` }}
            />
          </div>

          {/* Grouped by category (which implies timeline order) */}
          {Object.keys(categoryLabels).map((cat) => {
            const catTasks = tasks.filter((t) => t.category === cat);
            if (catTasks.length === 0) return null;
            return (
              <div key={cat} className="mb-6">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {categoryLabels[cat]}
                </h2>
                <div className="space-y-2">
                  {catTasks.map((task) => (
                    <Card key={task.id} className="p-3 flex items-center gap-3">
                      <Checkbox
                        checked={task.is_completed || false}
                        onCheckedChange={(c) => toggleTask(task.id, !!c)}
                      />
                      <span
                        className={`text-sm flex-1 ${
                          task.is_completed
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </span>
                      {task.due_date && (
                        <span className="text-xs text-muted-foreground">{task.due_date}</span>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </AppShell>
  );
};

export default MovingPlanner;
