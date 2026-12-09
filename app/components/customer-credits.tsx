"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase-browser";

export default function CustomerCredits() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [sessionToken, setSessionToken] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [owner, setOwner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadBalance(token: string) {
    const response = await fetch("/api/credits", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Could not load your credit balance."); return; }
    setOwner(Boolean(data.exempt));
    setBalance(typeof data.balance === "number" ? data.balance : null);
  }

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive || !data.session) return;
      setSessionToken(data.session.access_token);
      await loadBalance(data.session.access_token);
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id");
      if (params.get("payment") === "success" && sessionId) {
        setMessage("Checking your NardoPay payment securely...");
        const verified = await fetch("/api/nardopay/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ session_id: sessionId })
        });
        const result = await verified.json();
        if (alive) {
          setMessage(result.paid ? `Payment confirmed. ${result.credits} credits have been added to your account.` : result.message || result.error || "Payment is not confirmed yet.");
          await loadBalance(data.session.access_token);
          window.history.replaceState({}, "", window.location.pathname);
        }
      } else if (params.get("payment") === "cancelled") {
        setMessage("Checkout was cancelled. No credits were added.");
        window.history.replaceState({}, "", window.location.pathname);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setSessionToken(session?.access_token || "");
      if (session?.access_token) void loadBalance(session.access_token);
      else { setBalance(null); setOwner(false); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setMessage("Customer sign-in is not configured yet."); return; }
    setBusy(true); setMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setMessage(result.error.message);
    else if (result.data.session) {
      setSessionToken(result.data.session.access_token);
      await loadBalance(result.data.session.access_token);
      setMessage(mode === "signup" ? "Account created. Your 250 free starter credits are ready." : "Signed in successfully.");
    } else setMessage("Check your email to confirm your account, then sign in here.");
    setBusy(false);
  }

  async function buyCredits() {
    if (!sessionToken) { setMessage("Please sign in before buying credits."); return; }
    setBusy(true); setMessage("Preparing secure NardoPay checkout...");
    try {
      const response = await fetch("/api/nardopay", { method: "POST", headers: { Authorization: `Bearer ${sessionToken}` } });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
      window.location.assign(data.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Checkout could not be started.");
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSessionToken(""); setBalance(null); setOwner(false); setMessage("You are signed out.");
  }

  return (
    <section className="mt-8 rounded-2xl border border-purple-800 bg-slate-900 p-5">
      <h2 className="text-xl font-bold text-purple-300">BRASSAY Customer Credits</h2>
      <p className="mt-2 text-sm text-slate-300">New customers receive 250 free credits once. Buy 1,000 additional credits for NLe 230. No monthly subscription.</p>
      {!sessionToken ? (
        <form onSubmit={authenticate} className="mt-4 space-y-3">
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Customer email" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password (at least 6 characters)" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <button disabled={busy} className="w-full rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Please wait..." : mode === "signup" ? "Create customer account" : "Sign in"}</button>
          <button type="button" onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="w-full text-sm text-purple-300 underline">{mode === "signup" ? "Already have an account? Sign in" : "New customer? Create an account"}</button>
        </form>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4">
          {owner ? <p className="font-bold text-emerald-300">Studio owner account — exempt from customer credit charges.</p> : <p className="text-lg font-bold text-white">Credit balance: {balance === null ? "Loading..." : balance.toLocaleString()}</p>}
          {!owner && <button onClick={buyCredits} disabled={busy} className="mt-4 w-full rounded-xl bg-purple-600 px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "Please wait..." : "Buy 1,000 credits — NLe 230"}</button>}
          <button onClick={signOut} className="mt-3 text-sm text-slate-400 underline">Sign out</button>
        </div>
      )}
      {message && <p role="status" className="mt-3 rounded-lg bg-slate-950 p-3 text-sm text-slate-200">{message}</p>}
      {!supabase && <p className="mt-3 text-sm text-amber-300">Supabase customer authentication is not configured.</p>}
    </section>
  );
}
