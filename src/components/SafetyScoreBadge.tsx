import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";

interface SafetyScoreBadgeProps {
  score: number | null;
  loading?: boolean;
  compact?: boolean;
}

const SafetyScoreBadge = ({ score, loading, compact }: SafetyScoreBadgeProps) => {
  if (loading) {
    return (
      <span className="text-xs text-muted-foreground italic flex items-center gap-1">
        <Shield size={12} className="animate-pulse" /> Safety Score loading…
      </span>
    );
  }

  if (score == null) return null;

  const { label, className } = getScoreStyle(score);

  if (compact) {
    return (
      <Badge className={className}>
        <Shield size={10} className="mr-0.5" /> {score.toFixed(1)}
      </Badge>
    );
  }

  return (
    <Badge className={className}>
      <Shield size={10} className="mr-0.5" /> Safety: {score.toFixed(1)} — {label}
    </Badge>
  );
};

export const getScoreStyle = (score: number) => {
  if (score >= 8) {
    return {
      label: "Very Safe",
      className:
        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20",
      color: "green" as const,
    };
  }
  if (score >= 5) {
    return {
      label: "Average",
      className:
        "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20",
      color: "yellow" as const,
    };
  }
  return {
    label: "Higher Crime Area",
    className:
      "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30 hover:bg-red-500/20",
    color: "red" as const,
  };
};

export default SafetyScoreBadge;
