"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase-browser";

export default function PrivacyConsent() {
  const [visible, setVisible] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function check() {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      if (active && data.session) setVisible(true);
    }
    void check();
    const { data: listener } = supabase?.auth.onAuthStateChange((_event, session) => {
      if (active) setVisible(Boolean(session));
    }) ?? { data: { subscription: { unsubscribe() {} } } };
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  async function save() {
    if (!supabase || !acceptedPrivacy || !acceptedTerms) return;
    setBusy(true); setMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      for (const consentType of ["privacy_notice", "terms_of_service"]) {
        const response = await fetch("/api/privacy/consent", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ consentType, accepted: true }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not save your acknowledgement.");
      }
      setVisible(false);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save acknowledgement."); }
    finally { setBusy(false); }
  }
  if (!visible) return null;
  return <aside className="mx-auto mb-6 max-w-4xl rounded-2xl border border-purple-700 bg-slate-900 p-5 text-white">
    <h2 className="text-lg font-bold text-purple-300">Privacy and service terms</h2>
    <p className="mt-2 text-sm text-slate-300">Please review the BRASSAY Privacy Notice and Terms of Service. Your acknowledgement is recorded with the policy version and timestamp.</p>
    <div className="mt-3 flex flex-wrap gap-4 text-sm"><a className="text-purple-300 underline" href="/privacy">Privacy Notice</a><a className="text-purple-300 underline" href="/terms">Terms of Service</a></div>
    <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={acceptedPrivacy} onChange={e => setAcceptedPrivacy(e.target.checked)} className="mt-1" />I have read and acknowledge the Privacy Notice.</label>
    <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} className="mt-1" />I agree to the Terms of Service.</label>
    <button onClick={save} disabled={busy || !acceptedPrivacy || !acceptedTerms} className="mt-4 rounded-xl bg-purple-600 px-5 py-3 font-bold disabled:opacity-40">{busy ? "Saving..." : "Save acknowledgement"}</button>
    {message && <p role="alert" className="mt-3 text-sm text-amber-300">{message}</p>}
  </aside>;
}
