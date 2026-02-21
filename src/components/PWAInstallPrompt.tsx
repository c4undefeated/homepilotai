import { useState, useEffect } from "react";
import { X, Download, Share, Plus, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PWAInstallPrompt = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as any).standalone === true;
    setIsStandalone(standalone);

    if (standalone) return;

    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));
    setIsAndroid(/Android/.test(ua));

    const dismissed = localStorage.getItem("pwa-install-dismissed");
    if (dismissed && Date.now() - Number(dismissed) < 7 * 24 * 60 * 60 * 1000) return;

    const timer = setTimeout(() => setShowBanner(true), 3000);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const dismiss = () => {
    setShowBanner(false);
    setShowInstructions(false);
    localStorage.setItem("pwa-install-dismissed", String(Date.now()));
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      dismiss();
    } else {
      setShowInstructions(true);
    }
  };

  if (isStandalone || !showBanner) return null;

  return (
    <>
      {/* Banner */}
      {!showInstructions && (
        <div className="fixed bottom-20 md:bottom-4 left-4 right-4 z-50 max-w-md mx-auto animate-fade-up">
          <Card className="p-4 bg-card border-primary/20 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shrink-0">
                <Download size={20} className="text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-foreground text-sm">Install HomePilot AI</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Add to your home screen for the best experience — fast, full-screen, and works offline.
                </p>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" onClick={handleInstall} className="bg-gradient-primary text-primary-foreground rounded-full text-xs px-4">
                    Install App
                  </Button>
                  <Button size="sm" variant="ghost" onClick={dismiss} className="text-xs text-muted-foreground">
                    Not now
                  </Button>
                </div>
              </div>
              <button onClick={dismiss} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end md:items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-foreground text-lg">Add to Home Screen</h3>
              <button onClick={dismiss} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </button>
            </div>

            {isIOS && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Follow these steps in <strong>Safari</strong>:</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">1</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Tap the Share button</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        Look for the <Share size={12} /> icon at the bottom of Safari
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">2</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Scroll down and tap "Add to Home Screen"</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        Look for the <Plus size={12} /> icon next to it
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">3</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Tap "Add" to confirm</p>
                      <p className="text-xs text-muted-foreground">The app will appear on your home screen</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isAndroid && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Follow these steps in <strong>Chrome</strong>:</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">1</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Tap the menu button</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        Look for <MoreVertical size={12} /> in the top-right corner
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">2</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Tap "Add to Home screen"</p>
                      <p className="text-xs text-muted-foreground">Or "Install app" if available</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">3</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">Tap "Add" to confirm</p>
                      <p className="text-xs text-muted-foreground">The app icon will be added to your home screen</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!isIOS && !isAndroid && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">To install this app:</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">1</span>
                    <p className="text-sm font-medium text-foreground">Open this page in Chrome, Edge, or Safari</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">2</span>
                    <p className="text-sm font-medium text-foreground">Look for the install icon in the address bar or browser menu</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">3</span>
                    <p className="text-sm font-medium text-foreground">Click "Install" to add to your device</p>
                  </div>
                </div>
              </div>
            )}

            <Button onClick={dismiss} variant="outline" className="w-full mt-5 rounded-full">
              Got it
            </Button>
          </Card>
        </div>
      )}
    </>
  );
};

export default PWAInstallPrompt;
