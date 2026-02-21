import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "user" | "support" | "admin";

export const useUserRole = () => {
  const { user } = useAuth();
  const [role, setRole] = useState<UserRole>("user");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }

    const checkRoles = async () => {
      const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" as any });
      if (isAdmin) { setRole("admin"); setLoading(false); return; }

      const { data: isSupport } = await supabase.rpc("has_role", { _user_id: user.id, _role: "support" as any });
      if (isSupport) { setRole("support"); setLoading(false); return; }

      setRole("user");
      setLoading(false);
    };

    checkRoles();
  }, [user]);

  return {
    role,
    loading,
    isAdmin: role === "admin",
    isSupport: role === "support",
    isStaff: role === "admin" || role === "support",
  };
};
