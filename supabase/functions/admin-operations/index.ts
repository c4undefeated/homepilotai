import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check caller role
    const { data: callerRoles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id);

    const callerRole = callerRoles?.find((r: any) => r.role === "admin")
      ? "admin"
      : callerRoles?.find((r: any) => r.role === "support")
      ? "support"
      : "user";

    if (callerRole === "user") {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, ...params } = await req.json();

    switch (action) {
      case "list_users": {
        const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
        if (error) throw error;

        const { data: profiles } = await supabaseAdmin.from("profiles").select("*");
        const { data: roles } = await supabaseAdmin.from("user_roles").select("*");

        const enriched = users.map((u: any) => {
          const profile = profiles?.find((p: any) => p.user_id === u.id);
          const userRoles = roles?.filter((r: any) => r.user_id === u.id) || [];
          const topRole = userRoles.find((r: any) => r.role === "admin")
            ? "admin"
            : userRoles.find((r: any) => r.role === "support")
            ? "support"
            : "user";
          return {
            id: u.id,
            email: u.email,
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at,
            display_name: profile?.display_name,
            subscription_plan: profile?.subscription_plan || "free",
            is_disabled: profile?.is_disabled || false,
            role: topRole,
          };
        });

        return new Response(JSON.stringify({ users: enriched }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_email": {
        const { user_id, new_email } = params;
        const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, { email: new_email });
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "send_password_reset": {
        const { email } = params;
        const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "toggle_disable": {
        const { user_id, disabled } = params;
        const { error: profileError } = await supabaseAdmin
          .from("profiles")
          .update({ is_disabled: disabled })
          .eq("user_id", user_id);
        if (profileError) throw profileError;

        const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          ban_duration: disabled ? "876600h" : "none",
        });
        if (authError) throw authError;

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_user": {
        if (callerRole !== "admin") {
          return new Response(JSON.stringify({ error: "Admin only" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { user_id } = params;
        const { error } = await supabaseAdmin.auth.admin.deleteUser(user_id);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "set_role": {
        if (callerRole !== "admin") {
          return new Response(JSON.stringify({ error: "Admin only" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { user_id, role } = params;

        if (role === "support") {
          const { error } = await supabaseAdmin
            .from("user_roles")
            .upsert({ user_id, role: "support" }, { onConflict: "user_id,role" });
          if (error) throw error;
        } else if (role === "user") {
          const { error } = await supabaseAdmin
            .from("user_roles")
            .delete()
            .eq("user_id", user_id)
            .eq("role", "support");
          if (error) throw error;
        }

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_inquiries": {
        const { data, error } = await supabaseAdmin
          .from("inquiries")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) throw error;

        // Enrich with user emails
        const userIds = [...new Set((data || []).map((i: any) => i.user_id))];
        const userEmails: Record<string, string> = {};
        for (const uid of userIds) {
          const { data: userData } = await supabaseAdmin.auth.admin.getUserById(uid as string);
          if (userData?.user?.email) userEmails[uid as string] = userData.user.email;
        }

        const enriched = (data || []).map((i: any) => ({
          ...i,
          user_email: userEmails[i.user_id] || "unknown",
        }));

        return new Response(JSON.stringify({ inquiries: enriched }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_inquiry": {
        const { inquiry_id, ...updates } = params;
        const { error } = await supabaseAdmin
          .from("inquiries")
          .update(updates)
          .eq("id", inquiry_id);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
