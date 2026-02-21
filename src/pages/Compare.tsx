import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Bed, Bath, Ruler, Star, MapPin } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

const Compare = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const homes = (location.state?.homes || []) as any[];

  if (homes.length < 2) {
    return (
      <AppShell>
        <div className="text-center py-16">
          <p className="text-muted-foreground">Select at least 2 homes from Favorites to compare.</p>
          <Button variant="outline" onClick={() => navigate("/favorites")} className="mt-4">Go to Favorites</Button>
        </div>
      </AppShell>
    );
  }

  const scoreColor = (s: number) => s >= 8 ? "text-accent" : s >= 5 ? "text-yellow-500" : "text-destructive";

  const rows: { label: string; render: (h: any) => React.ReactNode }[] = [
    { label: "Rent", render: h => <span className="font-bold text-primary">${Number(h.price || 0).toLocaleString()}/mo</span> },
    { label: "Beds", render: h => <span className="flex items-center gap-1"><Bed size={14} /> {h.bedrooms || "—"}</span> },
    { label: "Baths", render: h => <span className="flex items-center gap-1"><Bath size={14} /> {h.bathrooms || "—"}</span> },
    { label: "Sqft", render: h => <span className="flex items-center gap-1"><Ruler size={14} /> {h.sqft || "—"}</span> },
    { label: "Price Score", render: h => <span className={`font-semibold ${scoreColor(h.price_score || 0)}`}>{h.price_score || "—"}/10</span> },
    { label: "Area Score", render: h => <span className={`font-semibold ${scoreColor(h.neighborhood_score || 0)}`}>{h.neighborhood_score || "—"}/10</span> },
    { label: "Rating", render: h => h.rating ? (
      <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <Star key={s} size={12} className={s <= h.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"} />)}</div>
    ) : "—" },
    { label: "Notes", render: h => <span className="text-xs">{h.personal_notes || "—"}</span> },
  ];

  return (
    <AppShell>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-4 text-sm">
        <ArrowLeft size={16} /> Back
      </button>

      <h1 className="text-2xl font-display font-bold text-foreground mb-6">Compare Properties</h1>

      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full min-w-[500px]">
          <thead>
            <tr>
              <th className="text-left text-sm text-muted-foreground py-2 pr-4 w-24"></th>
              {homes.map(h => (
                <th key={h.id} className="text-left py-2 px-2">
                  <div className="font-display font-semibold text-foreground text-sm">{h.title}</div>
                  {h.address && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin size={10} /> {h.address}</p>}
                  {h.is_hidden_deal && <Badge className="bg-accent text-accent-foreground text-xs mt-1">Deal</Badge>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.label} className="border-t border-border">
                <td className="text-sm font-medium text-muted-foreground py-3 pr-4">{row.label}</td>
                {homes.map(h => (
                  <td key={h.id} className="py-3 px-2 text-sm">{row.render(h)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
};

export default Compare;
