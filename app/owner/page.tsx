"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";

type EngineStatus = {
  connected?: boolean;
  ownerVerified?: boolean;
  engineStatus?: string;
  message?: string;
  privateEngine?: {
    mode?: string;
    storyPlanner?: string;
    localVideoRendering?: string;
    videoGeneration?: string;
    voiceGeneration?: string;
    paidProviderCalls?: boolean;
  };
};

export default function OwnerPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("Checking configuration...");
  const [busy, setBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [engine, setEngine] = useState<EngineStatus | null>(null);
  const [engineBusy, setEngineBusy] = useState(false);

  async function checkEngine(token: string) {
    setEngineBusy(true);
    try {
      const response = await fetch("/api/engine/status", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const result = await response.json() as EngineStatus;
      setEngine(result);
      if (!response.ok) {
        setIsOwner(false);
        setStatus(result.message || "BRASSAY could not verify the studio owner connection.");
        return;
      }
      setIsOwner(Boolean(result.ownerVerified));
      setStatus(result.message || "BRASSAY owner connection checked.");
    } catch {
      setEngine(null);
      setStatus("Could not reach the BRASSAY private engine status endpoint. Please try again.");
    } finally {
      setEngineBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setStatus("Supabase sign-in is not configured. Check the Vercel Supabase URL and publishable key.");
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const token = data.session?.access_token;
      if (!token) {
        setStatus("Sign in with the BRASSAY STUDIOS owner account.");
        return;
      }
      await checkEngine(token);
    });
    return () => { active = false; };
  }, []);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setStatus("Signing in...");
    setEngine(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      setStatus(error?.message || "Sign-in failed.");
      setBusy(false);
      return;
    }
    await checkEngine(data.session.access_token);
    setBusy(false);
  }

  async function refreshEngine() {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session?.access_token) {
      setIsOwner(false);
      setEngine(null);
      setStatus("Your session has expired. Please sign in again.");
      return;
    }
    await checkEngine(data.session.access_token);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setIsOwner(false);
    setEngine(null);
    setStatus("Signed out.");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <section className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <p className="text-sm font-bold tracking-widest text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-2xl font-black">Studio Owner Access</h1>
        <p className="mt-3 text-sm text-slate-400">Sign in using the owner account registered in Supabase Authentication. Your password is sent directly to Supabase Auth; BRASSAY does not store it.</p>
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Owner email" autoComplete="username" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
          <button disabled={busy || !supabase} className="w-full rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Please wait..." : "Sign in"}</button>
        </form>
        <p role="status" className="mt-5 rounded-xl bg-slate-950 p-4 text-sm text-slate-300">{status}</p>

        <div className="mt-5 rounded-xl border border-cyan-800 bg-slate-950 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-cyan-300">BRASSAY Private Engine</h2>
            <span className={isOwner && engine?.connected ? "rounded-full bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-300" : "rounded-full bg-amber-950 px-3 py-1 text-xs font-bold text-amber-300"}>
              {engineBusy ? "CHECKING" : isOwner && engine?.connected ? "OWNER CONNECTED" : "NOT CONNECTED"}
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            {engine?.message || "Sign in with the studio owner account to verify the private engine connection."}
          </p>
          {isOwner && engine?.privateEngine && (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-400">Operating direction</dt><dd className="text-right">{engine.privateEngine.mode}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-400">Story planner</dt><dd>{engine.privateEngine.storyPlanner}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-400">Local video rendering</dt><dd className="text-emerald-300">{engine.privateEngine.localVideoRendering || "not checked"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-400">AI video generation</dt><dd className="text-amber-300">{engine.privateEngine.videoGeneration}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-400">Voice generation</dt><dd className="text-amber-300">{engine.privateEngine.voiceGeneration}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-400">Paid provider calls</dt><dd>{engine.privateEngine.paidProviderCalls ? "Enabled" : "Off"}</dd></div>
            </dl>
          )}
          <button type="button" onClick={refreshEngine} disabled={!isOwner || engineBusy} className="mt-4 w-full rounded-lg border border-cyan-700 px-4 py-3 text-sm font-bold text-cyan-200 disabled:opacity-40">
            {engineBusy ? "Checking connection..." : "Check engine connection"}
          </button>
        </div>

        {isOwner && <div className="mt-4 rounded-xl border border-emerald-700 p-4 text-emerald-300"><strong>Studio owner identity verified</strong><p className="mt-1 text-sm">Your owner account is recognized. This verification does not mean the AI video or voice engines are complete. The app currently makes story plans and short browser-rendered animatics; the private video-generation engine remains a development task.</p></div>}
        <div className="mt-6 flex gap-3">
          <button onClick={signOut} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Sign out</button>
          <button onClick={() => router.push("/")} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Back to movie maker</button>
        </div>
      </section>
    </main>
  );
}
