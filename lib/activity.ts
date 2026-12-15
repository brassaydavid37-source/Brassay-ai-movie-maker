import { supabase } from "@/lib/supabase-browser";

type ActivityInput = {
  eventName: string;
  category: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, string | number | boolean>;
  outcome?: "success" | "failure";
};

export async function recordActivity(input: ActivityInput) {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      keepalive: true
    });
    if (!response.ok) console.warn("BRASSAY activity was not recorded.");
  } catch {
    // Activity tracking must never block the customer's main task.
  }
}
