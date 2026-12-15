"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";
import { recordActivity } from "@/lib/activity";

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
    gpuWorker?: string;
    imageGeneration?: string;
  };
};

type ActivityEvent = { id: number; actor_user_id: string | null; event_name: string; category: string; outcome: string; created_at: string; metadata: Record<string, unknown> };

type WorkerHealth = {
  ok?: boolean;
  status?: string;
  workerId?: string;
  capabilities?: string[];
  modelVersions?: Record<string, string>;
  message?: string;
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
  const [worker, setWorker] = useState<WorkerHealth | null>(null);
  const [workerBusy, setWorkerBusy] = useState(false);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [activityError, setActivityError] = useState("");
  const [activityBusy, setActivityBusy] = useState(false);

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
      if (result.ownerVerified) void loadActivity(token);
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
    await recordActivity({ eventName: "auth.sign_in", category: "auth" });
    await checkEngine(data.session.access_token);
    setBusy(false);
  }

  async function loadActivity(token?: string) {
    if (!supabase) return;
    setActivityBusy(true);
    setActivityError("");
    try {
      let accessToken = token;
      if (!accessToken) {
        const { data } = await supabase.auth.getSession();
        accessToken = data.session?.access_token;
      }
      if (!accessToken) throw new Error("Sign in required.");
      const response = await fetch("/api/owner/activity", {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load activity.");
      setActivity(Array.isArray(data.events) ? data.events : []);
    } catch (error) {
      setActivityError(error instanceof Error ? error.message : "Could not load activity.");
    } finally {
      setActivityBusy(false);
    }
  }

  async function checkWorker() {
    if (!supabase) return;
    setWorkerBusy(true);
    setWorker(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setWorker({ ok: false, status: "sign_in_required" });
        return;
      }
      const response = await fetch("/api/engine/worker-health", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const result = await response.json() as WorkerHealth;
      setWorker(result);
    } catch {
      setWorker({ ok: false, status: "health_check_failed" });
    } finally {
      setWorkerBusy(false);
    }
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
    setWorker(null);
    setActivity([]);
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
          <div className="mt-4 rounded-lg border border-slate-700 bg-slate-900 p-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-cyan-200">Private GPU worker</h3>
              <span className={worker?.ok ? "text-xs font-bold text-emerald-300" : "text-xs font-bold text-amber-300"}>{workerBusy ? "CHECKING" : worker?.ok ? "HEALTHY" : worker?.status?.replaceAll("_", " ").toUpperCase() || "NOT CHECKED"}</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-400">Checks the private worker using a server-side secret. No worker is assumed to exist until a real machine is connected.</p>
            {worker?.workerId && <p className="mt-2 text-xs text-slate-300">Worker: {worker.workerId}</p>}
            {worker?.capabilities?.length ? <p className="mt-1 text-xs text-slate-300">Capabilities: {worker.capabilities.join(", ")}</p> : null}
            {worker?.status === "worker_not_connected" && <p className="mt-2 text-xs text-amber-200">No GPU worker is configured yet. This check does not start paid services.</p>}
            <button type="button" onClick={checkWorker} disabled={!isOwner || workerBusy} className="mt-3 w-full rounded-lg border border-cyan-700 px-3 py-2 text-xs font-bold text-cyan-200 disabled:opacity-40">{workerBusy ? "Checking private worker..." : "Check private GPU worker"}</button>
          </div>
          <button type="button" onClick={refreshEngine} disabled={!isOwner || engineBusy} className="mt-4 w-full rounded-lg border border-cyan-700 px-4 py-3 text-sm font-bold text-cyan-200 disabled:opacity-40">
            {engineBusy ? "Checking connection..." : "Check engine connection"}
          </button>
        </div>

        {isOwner && <section className="mt-6 rounded-xl border border-cyan-800 bg-slate-950 p-4">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="font-bold text-cyan-300">Customer Activity Monitor</h2><p className="mt-1 text-xs text-slate-400">Latest customer and studio events. Customer IDs are shown instead of private account details.</p></div>
            <button type="button" onClick={() => loadActivity()} disabled={activityBusy} className="rounded-lg border border-cyan-700 px-3 py-2 text-xs font-bold text-cyan-200 disabled:opacity-50">{activityBusy ? "Loading..." : "Refresh"}</button>
          </div>
          {activityError && <p className="mt-3 rounded-lg bg-amber-950 p-3 text-xs text-amber-200">{activityError}</p>}
          {!activityError && activity.length === 0 && <p className="mt-3 text-sm text-slate-400">No activity records yet. Apply the activity audit migration and configure the server key to start collecting events.</p>}
          <div className="mt-3 space-y-2">
            {activity.map(item => <div key={item.id} className="rounded-lg border border-slate-800 bg-slate-900 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-white">{item.event_name.replaceAll(".", " · ").replaceAll("_", " ")}</strong><span className="text-xs text-cyan-300">{item.category}</span></div>
              <p className="mt-1 break-all text-xs text-slate-400">Customer: {item.actor_user_id || "System"} · {item.outcome}</p>
              <p className="mt-1 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p>
            </div>)}
          </div>
        </section>}
        {isOwner && <div className="mt-4 rounded-xl border border-emerald-700 p-4 text-emerald-300"><strong>Studio owner identity verified</strong><p className="mt-1 text-sm">Your owner account is recognized. This verification does not mean the AI video or voice engines are complete. The app currently makes story plans and short browser-rendered animatics; the private video-generation engine remains a development task.</p></div>}
        <div className="mt-6 flex gap-3">
          <a href="/owner/privacy" className="rounded-lg bg-cyan-800 px-4 py-2 text-sm font-semibold">Privacy requests</a>\n          <button onClick={signOut} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Sign out</button>
          <button onClick={() => router.push("/")} className="rounded-lg bg-slate-700 px-4 py-2 text-sm">Back to movie maker</button>
        </div>
      </section>
    </main>
  );
}
