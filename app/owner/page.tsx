"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";

export default function OwnerPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("Checking configuration...");
  const [busy, setBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setStatus("Supabase sign-in is not configured. Check the Vercel Supabase URL and publishable key.");
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      const token = data.session?.access_token;
      if (!token) {
        setStatus("Sign in with the BRASSAY STUDIOS owner account.");
        return;
      }
      const response = await fetch("/api/owner-check", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      });
      const result = await response.json();
      setIsOwner(Boolean(result.isOwner));
      setStatus(result.isOwner
        ? "Owner verified. This identifies your studio account; customer credit accounting is not yet connected."
        : "Signed in, but this account is not the registered studio owner.");
    });
  }, []);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setStatus("Signing in...");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      setStatus(error?.message || "Sign-in failed.");
      setBusy(false);
      return;
    }
    const response = await fetch("/api/owner-check", {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      cache: "no-store"
    });
    const result = await response.json();
    setIsOwner(Boolean(result.isOwner));
    setStatus(result.isOwner
      ? "Owner verified. Your BRASSAY app account is exempt from customer credit charges."
      : "This email is not the registered BRASSAY owner account.");
    setBusy(false);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setIsOwner(false);
    setStatus("Signed out.");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <section className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <p className="text-sm font-bold tracking-widest text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-2xl font-black">Studio Owner Access</h1>
        <p className="mt-3 text-sm text-slate-400">Sign in using the owner account registered in Supabase Authentication.</p>
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Owner email" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <button disabled={busy || !supabase} className="w-full rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Please wait..." : "Sign in"}</button>
        </form>
        <p className="mt-5 rounded-xl bg-slate-950 p-4 text-sm text-slate-300">{status}</p>
        {isOwner && <div className="mt-4 rounded-xl border border-emerald-700 p-4 text-emerald-300"><strong>Owner account verified</strong><p className="mt-1 text-sm">Your studio owner identity is verified. The current app does not yet have a connected credit ledger. RunPod GPU usage is billed separately by RunPod.</p></div>}
        <div className="mt-6 flex gap-3">
          <button onClick={signOut} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Sign out</button>
          <button onClick={() => router.push("/")} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Back to movie maker</button>
        </div>
      </section>
    </main>
  );
}
