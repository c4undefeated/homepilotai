import { Badge } from "@/components/ui/badge";

interface AffordabilityBadgeProps {
  listingPrice: number | null;
  recommendedMaxRent: number | null;
}

const AffordabilityBadge = ({ listingPrice, recommendedMaxRent }: AffordabilityBadgeProps) => {
  if (!recommendedMaxRent) {
    return (
      <span className="text-xs text-muted-foreground italic">Set budget to see affordability</span>
    );
  }

  if (!listingPrice) {
    return (
      <Badge variant="outline" className="text-xs border-muted-foreground/30 text-muted-foreground">
        Unknown
      </Badge>
    );
  }

  const ratio = listingPrice / recommendedMaxRent;

  if (ratio <= 0.85) {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">
        Affordable
      </Badge>
    );
  }

  if (ratio <= 1.05) {
    return (
      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20">
        Stretch
      </Badge>
    );
  }

  return (
    <Badge className="bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30 hover:bg-red-500/20">
      Over budget
    </Badge>
  );
};

export const getAffordabilityLevel = (listingPrice: number | null, recommendedMaxRent: number | null): "affordable" | "stretch" | "over" | "unknown" | null => {
  if (!recommendedMaxRent) return null;
  if (!listingPrice) return "unknown";
  const ratio = listingPrice / recommendedMaxRent;
  if (ratio <= 0.85) return "affordable";
  if (ratio <= 1.05) return "stretch";
  return "over";
};

export default AffordabilityBadge;
