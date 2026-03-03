import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { X, ExternalLink, Copy, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  label?: string;
}

const InAppBrowserModal = ({ open, onOpenChange, url, label = "External site" }: Props) => {
  const { toast } = useToast();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!open) setBlocked(false);
  }, [open]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    toast({ title: "Link copied!" });
  };

  const openExternal = () => {
    window.open(url, "_blank", "noopener,noreferrer");
    onOpenChange(false);
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border bg-card shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onOpenChange(false)}
          className="h-8 w-8 p-0 shrink-0"
        >
          <X size={18} />
        </Button>
        <span className="text-xs text-muted-foreground flex-1 truncate min-w-0">
          You're viewing an external site
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={copyLink} className="h-8 px-2 text-xs gap-1">
            <Copy size={12} />
            <span className="hidden sm:inline">Copy link</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={openExternal} className="h-8 px-2 text-xs gap-1">
            <ExternalLink size={12} />
            <span className="hidden sm:inline">Open in browser</span>
          </Button>
        </div>
      </div>

      {/* Content area */}
      {blocked ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <AlertCircle size={28} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2">This site can't be embedded.</p>
            <p className="text-sm text-muted-foreground">
              Tap "Open in browser" to continue your application.
            </p>
          </div>
          <Button onClick={openExternal} className="bg-gradient-primary text-primary-foreground gap-2">
            <ExternalLink size={16} /> Open in browser
          </Button>
        </div>
      ) : (
        <div className="flex-1 relative flex flex-col">
          <iframe
            key={url}
            src={url}
            className="flex-1 w-full border-0"
            title={label}
            onError={() => setBlocked(true)}
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
          />
          <button
            onClick={() => setBlocked(true)}
            className="absolute bottom-4 right-4 text-xs text-muted-foreground underline bg-background/80 backdrop-blur-sm px-2 py-1 rounded"
          >
            Site not loading?
          </button>
        </div>
      )}
    </div>,
    document.body
  );
};

export default InAppBrowserModal;
