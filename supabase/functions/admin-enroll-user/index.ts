import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "https://YOUR_LMS_DOMAIN",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return Response.json({ error: "Authentication required" }, { status: 401, headers: corsHeaders });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) {
    return Response.json({ error: "Function environment is incomplete" }, { status: 500, headers: corsHeaders });
  }

  // Validate the caller's JWT with Auth; never trust a user ID or role from the request body.
  const callerClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: userError } = await callerClient.auth.getUser();
  if (userError || !user) return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });

  const adminClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: profile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", user.id).single();
  if (profileError || profile?.role !== "admin") {
    return Response.json({ error: "Admin access required" }, { status: 403, headers: corsHeaders });
  }

  let payload: { user_id?: string; course_id?: string };
  try { payload = await req.json(); } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: corsHeaders });
  }
  if (!payload.user_id || !payload.course_id) {
    return Response.json({ error: "user_id and course_id are required" }, { status: 400, headers: corsHeaders });
  }

  const { error } = await adminClient.from("enrollments").upsert({
    user_id: payload.user_id,
    course_id: payload.course_id,
    status: "active",
  }, { onConflict: "user_id,course_id" });

  if (error) return Response.json({ error: "Unable to create enrollment" }, { status: 400, headers: corsHeaders });
  return Response.json({ success: true }, { headers: corsHeaders });
});
