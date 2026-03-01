import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import HomeFinder from "./pages/HomeFinder";
import Applications from "./pages/Applications";
import MovingPlanner from "./pages/MovingPlanner";
import LivingDashboard from "./pages/LivingDashboard";
import LeaseIntelligence from "./pages/LeaseIntelligence";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSupportTeam from "./pages/admin/AdminSupportTeam";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminActivity from "./pages/admin/AdminActivity";
import AdminInquiries from "./pages/admin/AdminInquiries";
import AdminListings from "./pages/admin/AdminListings";
import PropertyDetails from "./pages/PropertyDetails";
import Favorites from "./pages/Favorites";
import Compare from "./pages/Compare";
import Onboarding from "./pages/Onboarding";
import Settings from "./pages/Settings";
import BillingUpgrade from "./pages/BillingUpgrade";
import BillingSuccess from "./pages/BillingSuccess";
import BillingCancel from "./pages/BillingCancel";
import NotFound from "./pages/NotFound";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Refunds from "./pages/Refunds";
import Pricing from "./pages/Pricing";
import Affordability from "./pages/Affordability";
import RentalProfile from "./pages/RentalProfile";
import SavedSearches from "./pages/SavedSearches";
import CheckEmail from "./pages/CheckEmail";
import AuthCallback from "./pages/AuthCallback";
import PWAInstallPrompt from "./components/PWAInstallPrompt";

const queryClient = new QueryClient();

// Cache key for sessionStorage — invalidated on sign-out
const onboardingCacheKey = (userId: string) => `livify_onboarding_${userId}`;

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    if (!user || loading) return;

    // Check sessionStorage first — avoids a DB round-trip on every route change.
    // Only cache "completed" (true) since that state is permanent once set.
    const cacheKey = onboardingCacheKey(user.id);
    const cached = sessionStorage.getItem(cacheKey);
    if (cached === "done") {
      setNeedsOnboarding(false);
      setOnboardingChecked(true);
      return;
    }

    const check = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("user_id", user.id)
        .single();
      const notCompleted = data?.onboarding_completed === false;
      setNeedsOnboarding(notCompleted);
      setOnboardingChecked(true);
      // Cache only when completed — once true it never reverts
      if (!notCompleted) sessionStorage.setItem(cacheKey, "done");
    };
    check();
  }, [user, loading]);

  if (loading || !onboardingChecked) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const OnboardingRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <PWAInstallPrompt />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/check-email" element={<CheckEmail />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/onboarding" element={<OnboardingRoute><Onboarding /></OnboardingRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/home-finder" element={<ProtectedRoute><HomeFinder /></ProtectedRoute>} />
            <Route path="/applications" element={<ProtectedRoute><Applications /></ProtectedRoute>} />
            <Route path="/moving-planner" element={<ProtectedRoute><MovingPlanner /></ProtectedRoute>} />
            <Route path="/living-dashboard" element={<ProtectedRoute><LivingDashboard /></ProtectedRoute>} />
            <Route path="/lease-intelligence" element={<ProtectedRoute><LeaseIntelligence /></ProtectedRoute>} />
            <Route path="/property-details" element={<ProtectedRoute><PropertyDetails /></ProtectedRoute>} />
            <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
            <Route path="/compare" element={<ProtectedRoute><Compare /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/affordability" element={<ProtectedRoute><Affordability /></ProtectedRoute>} />
            <Route path="/rental-profile" element={<ProtectedRoute><RentalProfile /></ProtectedRoute>} />
            <Route path="/saved-searches" element={<ProtectedRoute><SavedSearches /></ProtectedRoute>} />
            <Route path="/billing/upgrade" element={<ProtectedRoute><BillingUpgrade /></ProtectedRoute>} />
            <Route path="/billing/success" element={<ProtectedRoute><BillingSuccess /></ProtectedRoute>} />
            <Route path="/billing/cancel" element={<BillingCancel />} />
            <Route path="/admin" element={<ProtectedRoute><AdminOverview /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/support" element={<ProtectedRoute><AdminSupportTeam /></ProtectedRoute>} />
            <Route path="/admin/subscriptions" element={<ProtectedRoute><AdminSubscriptions /></ProtectedRoute>} />
            <Route path="/admin/activity" element={<ProtectedRoute><AdminActivity /></ProtectedRoute>} />
            <Route path="/admin/inquiries" element={<ProtectedRoute><AdminInquiries /></ProtectedRoute>} />
            <Route path="/admin/listings" element={<ProtectedRoute><AdminListings /></ProtectedRoute>} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/refunds" element={<Refunds />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
