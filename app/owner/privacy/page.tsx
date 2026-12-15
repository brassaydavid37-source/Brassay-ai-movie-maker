"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase-browser";

type RequestRow = { id: number; user_id: string; request_type: string; details: string | null; status: string; created_at: string };
export default function OwnerPrivacyPage() {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [message, setMessage] = useState("Checking owner access...");
  const [busy, setBusy] = useState(false);
  async function load() {
    if (!supabase) { setMessage("Supabase is not configured."); return; }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Sign in with the studio owner account first.");
      const response = await fetch("/api/privacy/requests", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load requests.");
      setRows(result.requests || []); setMessage("Owner access verified. Customer privacy requests are listed below.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load privacy requests."); }
    finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-white"><section className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
    <p className="text-sm font-bold tracking-widest text-purple-400">BRASSAY STUDIOS</p><h1 className="mt-2 text-2xl font-black">Privacy Request Review</h1>
    <p className="mt-3 rounded-xl bg-slate-950 p-3 text-sm text-slate-300">{message}</p>
    <button onClick={load} disabled={busy} className="mt-4 rounded-lg border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-200">{busy ? "Loading..." : "Refresh requests"}</button>
    <div className="mt-5 space-y-3">{rows.map(row => <article key={row.id} className="rounded-xl border border-slate-700 bg-slate-950 p-4">
      <div className="flex flex-wrap justify-between gap-2"><strong>Request #{row.id}: {row.request_type}</strong><span className="text-xs text-cyan-300">{row.status}</span></div>
      <p className="mt-2 break-all text-xs text-slate-400">Customer ID: {row.user_id}</p><p className="mt-2 text-sm text-slate-300">{row.details || "No additional details."}</p><p className="mt-2 text-xs text-slate-500">{new Date(row.created_at).toLocaleString()}</p>
    </article>)}</div>
    <p className="mt-5 text-xs text-amber-200">Review each request manually, verify the requester, document the decision, and complete any access/export/deletion action securely. The dashboard does not automatically fulfil requests.</p>
    <a href="/owner" className="mt-4 inline-block text-purple-300 underline">Back to owner dashboard</a>
  </section></main>;
}
