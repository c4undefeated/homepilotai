import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LayoutGrid, ExternalLink } from "lucide-react";

interface Floorplan {
  id: string;
  label: string;
  beds: number | null;
  baths: number | null;
  sqft_min: number | null;
  sqft_max: number | null;
  rent_min: number | null;
  rent_max: number | null;
  url: string;
  is_all_floorplans: boolean;
}

interface Props {
  placeId: string;
  onFloorplanView?: (label: string, url: string) => void;
}

const FloorplansButton = ({ placeId, onFloorplanView }: Props) => {
  const [floorplans, setFloorplans] = useState<Floorplan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showList, setShowList] = useState(false);

  useEffect(() => {
    if (!placeId) return;
    const load = async () => {
      const { data } = await supabase
        .from("property_floorplans" as any)
        .select("*")
        .eq("place_id", placeId)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      setFloorplans((data as any[]) || []);
      setLoading(false);
    };
    load();
  }, [placeId]);

  if (loading || floorplans.length === 0) return null;

  const openFloorplan = (fp: Floorplan) => {
    // Store last viewed floorplan for inquiry context
    sessionStorage.setItem("lastViewedFloorplan", JSON.stringify({ label: fp.label, url: fp.url }));
    onFloorplanView?.(fp.label, fp.url);
    window.open(fp.url, "_blank");
  };

  // Single "See all" link — open directly
  if (floorplans.length === 1) {
    return (
      <Button
        variant="outline"
        onClick={() => openFloorplan(floorplans[0])}
        className="rounded-full"
      >
        <LayoutGrid size={16} className="mr-1" />
        {floorplans[0].is_all_floorplans ? "See All Floorplans" : floorplans[0].label}
      </Button>
    );
  }

  // Multiple entries — show dropdown
  return (
    <>
      <Button variant="outline" onClick={() => setShowList(true)} className="rounded-full">
        <LayoutGrid size={16} className="mr-1" /> Check Floorplans
      </Button>

      <Dialog open={showList} onOpenChange={setShowList}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Available Floorplans</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {floorplans.map(fp => (
              <button
                key={fp.id}
                onClick={() => { openFloorplan(fp); setShowList(false); }}
                className="w-full text-left p-3 rounded-lg border border-border hover:bg-muted transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground text-sm">{fp.label}</span>
                  <ExternalLink size={14} className="text-muted-foreground" />
                </div>
                <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                  {fp.sqft_min && fp.sqft_max && (
                    <span>{fp.sqft_min}–{fp.sqft_max} sqft</span>
                  )}
                  {fp.sqft_min && !fp.sqft_max && (
                    <span>{fp.sqft_min} sqft</span>
                  )}
                  {fp.rent_min && (
                    <span>From ${fp.rent_min.toLocaleString()}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FloorplansButton;
