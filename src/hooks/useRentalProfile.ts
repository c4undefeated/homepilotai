import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface RentalProfileData {
  full_name: string;
  phone: string;
  email: string;
  date_of_birth: string;
  employer_name: string;
  job_title: string;
  monthly_income: string;
  employment_type: string;
  employer_phone: string;
  employer_address: string;
  current_address: string;
  current_landlord_name: string;
  current_landlord_phone: string;
  current_landlord_email: string;
  monthly_rent: string;
  move_in_date: string;
  reason_for_leaving: string;
  previous_address: string;
  previous_landlord_name: string;
  previous_landlord_phone: string;
  reference1_name: string;
  reference1_phone: string;
  reference1_email: string;
  reference1_relationship: string;
  reference2_name: string;
  reference2_phone: string;
  reference2_email: string;
  reference2_relationship: string;
}

export const emptyProfile: RentalProfileData = {
  full_name: "",
  phone: "",
  email: "",
  date_of_birth: "",
  employer_name: "",
  job_title: "",
  monthly_income: "",
  employment_type: "",
  employer_phone: "",
  employer_address: "",
  current_address: "",
  current_landlord_name: "",
  current_landlord_phone: "",
  current_landlord_email: "",
  monthly_rent: "",
  move_in_date: "",
  reason_for_leaving: "",
  previous_address: "",
  previous_landlord_name: "",
  previous_landlord_phone: "",
  reference1_name: "",
  reference1_phone: "",
  reference1_email: "",
  reference1_relationship: "",
  reference2_name: "",
  reference2_phone: "",
  reference2_email: "",
  reference2_relationship: "",
};

const dbRowToProfile = (data: any): RentalProfileData => ({
  full_name: data.full_name || "",
  phone: data.phone || "",
  email: data.email || "",
  date_of_birth: data.date_of_birth || "",
  employer_name: data.employer_name || "",
  job_title: data.job_title || "",
  monthly_income: data.monthly_income != null ? String(data.monthly_income) : "",
  employment_type: data.employment_type || "",
  employer_phone: data.employer_phone || "",
  employer_address: data.employer_address || "",
  current_address: data.current_address || "",
  current_landlord_name: data.current_landlord_name || "",
  current_landlord_phone: data.current_landlord_phone || "",
  current_landlord_email: data.current_landlord_email || "",
  monthly_rent: data.monthly_rent != null ? String(data.monthly_rent) : "",
  move_in_date: data.move_in_date || "",
  reason_for_leaving: data.reason_for_leaving || "",
  previous_address: data.previous_address || "",
  previous_landlord_name: data.previous_landlord_name || "",
  previous_landlord_phone: data.previous_landlord_phone || "",
  reference1_name: data.reference1_name || "",
  reference1_phone: data.reference1_phone || "",
  reference1_email: data.reference1_email || "",
  reference1_relationship: data.reference1_relationship || "",
  reference2_name: data.reference2_name || "",
  reference2_phone: data.reference2_phone || "",
  reference2_email: data.reference2_email || "",
  reference2_relationship: data.reference2_relationship || "",
});

export const useRentalProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<RentalProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    if (!user) { setLoading(false); return; }
    const { data } = await (supabase as any)
      .from("rental_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    setProfile(data ? dbRowToProfile(data) : null);
    setLoading(false);
  };

  useEffect(() => { fetchProfile(); }, [user]);

  const save = async (values: RentalProfileData) => {
    if (!user) return new Error("Not authenticated");
    const { error } = await (supabase as any)
      .from("rental_profiles")
      .upsert({
        user_id: user.id,
        ...values,
        monthly_income: values.monthly_income ? parseFloat(values.monthly_income) : null,
        monthly_rent: values.monthly_rent ? parseFloat(values.monthly_rent) : null,
      }, { onConflict: "user_id" });
    if (!error) await fetchProfile();
    return error;
  };

  // Profile is considered "set up" if the user filled at least their name
  const hasProfile = !!profile && !!profile.full_name.trim();

  return { profile, loading, save, hasProfile, refetch: fetchProfile };
};
