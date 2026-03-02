interface AffordabilityBadgeProps {
  listingPrice: number | null;
  recommendedMaxRent: number | null;
}

const badgeBase: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  whiteSpace: "nowrap",
  fontWeight: 600,
  fontSize: "12px",
  padding: "4px 10px",
  borderRadius: "999px",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
  boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
  letterSpacing: "0.2px",
};

const badges = {
  affordable: {
    background: "linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), rgba(16,185,129,0.85)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.15)",
  },
  stretch: {
    background: "linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), rgba(245,158,11,0.90)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.10)",
  },
  over: {
    background: "linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), rgba(239,68,68,0.90)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.15)",
  },
  unknown: {
    background: "linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), rgba(100,116,139,0.75)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.10)",
  },
} as const;

import React from "react";

const AffordabilityBadge = ({ listingPrice, recommendedMaxRent }: AffordabilityBadgeProps) => {
  if (!recommendedMaxRent) {
    return (
      <span className="text-xs text-muted-foreground italic">Set budget to see affordability</span>
    );
  }

  if (!listingPrice) {
    return (
      <span style={{ ...badgeBase, ...badges.unknown }}>Unknown</span>
    );
  }

  const ratio = listingPrice / recommendedMaxRent;

  if (ratio <= 0.85) {
    return <span style={{ ...badgeBase, ...badges.affordable }}>Affordable</span>;
  }

  if (ratio <= 1.05) {
    return <span style={{ ...badgeBase, ...badges.stretch }}>Stretch</span>;
  }

  return <span style={{ ...badgeBase, ...badges.over }}>Over Budget</span>;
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
