"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase-browser";

export default function PrivacyCenterPage() {
  const [kind, setKind] = useState("access");
  const [details, setDetails] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!supabase) { setMessage("Account service is not configured."); return; }
    setBusy(true); setMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in before submitting a privacy request.");
      const response = await fetch("/api/privacy/requests", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ requestType: kind, details }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request could not be submitted.");
      setMessage(`Your ${kind} request was received. Reference #${result.request?.id || "pending"}. BRASSAY must review and respond; submission does not automatically delete or export data.`);
      setDetails("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Request failed."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-white"><section className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
    <p className="text-sm font-bold tracking-widest text-purple-400">BRASSAY STUDIOS</p><h1 className="mt-2 text-2xl font-black">Privacy Center</h1>
    <p className="mt-3 text-sm text-slate-300">Submit a request about personal information associated with your signed-in account. Requests are reviewed by the studio and are not automatically fulfilled.</p>
    <label className="mt-6 block text-sm font-semibold">Request type</label><select value={kind} onChange={e => setKind(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3"><option value="access">Request a copy / access</option><option value="correction">Request a correction</option><option value="deletion">Request account / data deletion</option></select>
    <label className="mt-4 block text-sm font-semibold">Details (optional)</label><textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3" placeholder="Tell us what information or correction you are requesting." />
    <button disabled={busy} onClick={submit} className="mt-4 w-full rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Submitting..." : "Submit privacy request"}</button>
    {message && <p role="status" className="mt-4 rounded-xl bg-slate-950 p-3 text-sm text-cyan-200">{message}</p>}
    <p className="mt-5 text-xs text-slate-500">Do not include passwords, payment-card numbers or authentication codes. For urgent account-security issues, contact the studio through its verified support channel.</p>
    <a className="mt-5 inline-block text-purple-300 underline" href="/privacy">Read the Privacy Notice</a>
  </section></main>;
}
