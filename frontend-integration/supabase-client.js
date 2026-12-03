// Load @supabase/supabase-js v2 before this module, or bundle it in your app.
const SUPABASE_URL = "https://YOUR_PROJECT_REF.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_PUBLISHABLE_OR_ANON_KEY";

if (!window.supabase?.createClient) {
  throw new Error("Load the Supabase JS v2 browser library before supabase-client.js");
}

export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export async function requireSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error("Please sign in to continue.");
  return data.session;
}
