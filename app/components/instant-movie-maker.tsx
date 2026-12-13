"use client";

import { useMemo, useRef, useState } from "react";
import { planBrassayShots } from "@/app/lib/brassay-video-engine";

type Scene = { title?: string; description?: string; prompt?: string; camera?: string; environment?: string; action?: string; mood?: string };
type Props = { title: string; idea: string; genre: string; style: string; scenes: Scene[] };

function drawMovieFrame(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene, index: number, progress: number, title: string, style: string) {
  const palettes = [
    ["#07152f", "#285078"], ["#31152d", "#a34b3f"], ["#102b35", "#397a70"],
    ["#241b43", "#7955a5"], ["#351b16", "#c16b39"], ["#071c2a", "#3b7180"]
  ];
  const [top, bottom] = palettes[index % palettes.length];
  const anime = style === "anime";
  const chineseCinema = style === "chinese-cinema";
  const africanCinema = style === "african-cinema";
  const sceneText = `${scene.title || ""} ${scene.description || ""} ${scene.prompt || ""}`.toLowerCase();
  const mood = (scene.mood || "").toLowerCase();
  const environment = /ocean|sea|ship|island|underwater|beach|coast/.test(sceneText) ? 5
    : /space|robot|cyber|future|futuristic|technology|machine/.test(sceneText) ? 4
    : /mountain|snow|ice|peak|cliff/.test(sceneText) ? 3
    : /desert|sand|dune|dry land/.test(sceneText) ? 2
    : /forest|jungle|woods|tree|wild/.test(sceneText) ? 1 : index % 5;
  const action = /fly|flying|soar|airborne/.test(sceneText) ? "fly"
    : /fight|battle|punch|combat|attack|warrior/.test(sceneText) ? "fight"
    : /run|running|chase|sprint|escape/.test(sceneText) ? "run" : "walk";
  const cameraMode = scene.camera || "wide";
  const camera = cameraMode === "tracking"
    ? Math.sin(progress * Math.PI * 2) * 46
    : cameraMode === "orbit"
      ? Math.sin(progress * Math.PI * 2) * 68
      : Math.sin(progress * Math.PI * 2) * 24;
  const cameraPush = cameraMode === "push-in"
    ? 1.10 + progress * 0.10
    : cameraMode === "low-angle"
      ? 1.13 + Math.sin(progress * Math.PI) * 0.035
      : cameraMode === "orbit"
        ? 1.06 + Math.sin(progress * Math.PI * 2) * 0.035
        : 1 + Math.sin(progress * Math.PI) * 0.045;
  const cameraTilt = cameraMode === "orbit"
    ? Math.sin(progress * Math.PI * 2) * 0.018
    : Math.sin(progress * Math.PI * 2) * 0.006;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2 + camera, h / 2);
  ctx.rotate(cameraTilt);
  ctx.scale(cameraPush, cameraPush);
  ctx.translate(-w / 2, -h / 2);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, top); bg.addColorStop(1, bottom);
  ctx.fillStyle = bg; ctx.fillRect(-40, 0, w + 80, h);

  // Moon/sun and drifting atmospheric lights.
  const orbX = w * (index % 2 ? .78 : .2);
  const orb = ctx.createRadialGradient(orbX, 180, 12, orbX, 180, 170);
  orb.addColorStop(0, "rgba(255,225,174,0.8)");
  orb.addColorStop(1, "rgba(255,225,174,0)");
  ctx.fillStyle = orb; ctx.fillRect(orbX - 180, 0, 360, 360);
  ctx.fillStyle = "rgba(255,235,200,0.88)";
  ctx.beginPath(); ctx.arc(orbX, 180, 34, 0, Math.PI * 2); ctx.fill();

  for (let i = 0; i < 36; i++) {
    const x = (i * 137 + progress * 85) % (w + 100);
    const y = 35 + ((i * 71) % 330);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }

  // Five reusable environments create visual variety while staying fully local.
  if (environment === 0) {
    for (let layer = 0; layer < 3; layer++) {
      const baseY = h * (.66 + layer * .075);
      for (let i = 0; i < 12; i++) {
        const bw = 75 + ((i * 31 + layer * 17) % 65);
        const bh = 90 + ((i * 53 + layer * 29) % 210);
        const x = i * 135 - 60 - progress * (layer + 1) * 34;
        ctx.fillStyle = layer === 0 ? "rgba(5,10,24,0.42)" : "rgba(3,7,18,0.72)";
        ctx.fillRect(x, baseY - bh, bw, bh + 170);
        ctx.fillStyle = "rgba(255,211,137,0.35)";
        for (let wx = x + 13; wx < x + bw - 8; wx += 22) for (let wy = baseY - bh + 18; wy < baseY - 12; wy += 28) if (Math.floor(wx + wy + i) % 3 !== 0) ctx.fillRect(wx, wy, 7, 11);
      }
    }
  } else if (environment === 1) {
    for (let i = 0; i < 13; i++) {
      const x = i * 115 - 40 - progress * 35;
      const y = h * .69 + (i % 3) * 15;
      ctx.fillStyle = i % 2 ? "#102e29" : "#174238";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 55, y - 170 - (i % 4) * 22); ctx.lineTo(x + 110, y); ctx.fill();
      ctx.fillStyle = "#071d1b"; ctx.fillRect(x + 48, y - 55, 14, 95);
    }
  } else if (environment === 2) {
    ctx.fillStyle = "#9a6545"; ctx.beginPath(); ctx.moveTo(0,h*.72); ctx.quadraticCurveTo(w*.3,h*.43,w*.55,h*.72); ctx.quadraticCurveTo(w*.8,h*.55,w,h*.7); ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.fill();
    ctx.fillStyle = "#593b35"; ctx.beginPath(); ctx.moveTo(0,h*.83); ctx.quadraticCurveTo(w*.4,h*.59,w*.72,h*.83); ctx.lineTo(w,h*.78); ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.fill();
  } else if (environment === 3) {
    for (let i = 0; i < 7; i++) {
      const x = i * 180 - 40 - progress * 28;
      ctx.fillStyle = i % 2 ? "#536d83" : "#344e6b";
      ctx.beginPath(); ctx.moveTo(x,h*.78); ctx.lineTo(x+90,h*.22+(i%3)*25); ctx.lineTo(x+180,h*.78); ctx.fill();
      ctx.fillStyle = "#dce8e7"; ctx.beginPath(); ctx.moveTo(x+65,h*.38+(i%3)*25); ctx.lineTo(x+90,h*.22+(i%3)*25); ctx.lineTo(x+116,h*.39+(i%3)*25); ctx.fill();
    }
  } else if (environment === 4) {
    for (let i = 0; i < 10; i++) {
      const x = i * 150 - 30 - progress * 48;
      ctx.fillStyle = "#14243b"; ctx.fillRect(x,h*.35,95,h*.42);
      ctx.strokeStyle = "#62d6d0"; ctx.lineWidth = 3; ctx.strokeRect(x+12,h*.4,70,h*.3);
      ctx.fillStyle = "rgba(80,220,230,.35)"; ctx.fillRect(x+16,h*.44,62,h*.22);
    }
  } else {
    ctx.fillStyle = "#123b58"; ctx.fillRect(0,h*.58,w,h*.42);
    for (let i=0;i<8;i++) {
      const y=h*.64+i*24;
      ctx.strokeStyle = "rgba(150,225,255,.45)"; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(0,y+Math.sin(progress*6+i)*8); ctx.quadraticCurveTo(w*.5,y-16,w,y+Math.cos(progress*6+i)*8); ctx.stroke();
    }
    for (let i=0;i<5;i++) {
      const x=i*230-60-progress*65;
      ctx.fillStyle="#102d40"; ctx.beginPath(); ctx.moveTo(x,h*.62); ctx.lineTo(x+65,h*.39); ctx.lineTo(x+130,h*.62); ctx.fill();
    }
  }
  if (anime) {
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
    for (let i=0;i<7;i++) { const x=(i*173+progress*120)%(w+40); ctx.beginPath(); ctx.moveTo(x,30+i*8); ctx.lineTo(x-22,65+i*8); ctx.stroke(); }
  }

  // Cinematic atmosphere: moving volumetric beams, a lens flare and subtle film grain.
  const beamX = w * (0.18 + 0.64 * ((progress * 0.22 + index * 0.17) % 1));
  const beam = ctx.createLinearGradient(beamX - 170, 0, beamX + 210, h * 0.78);
  beam.addColorStop(0, "rgba(255,225,180,0)");
  beam.addColorStop(0.48, mood === "tense" ? "rgba(255,90,75,0.10)" : "rgba(190,220,255,0.12)");
  beam.addColorStop(1, "rgba(255,225,180,0)");
  ctx.fillStyle = beam; ctx.fillRect(0, 0, w, h * 0.8);
  const flareX = orbX + Math.sin(progress * Math.PI * 2) * 24;
  const flare = ctx.createRadialGradient(flareX, 180, 2, flareX, 180, 105);
  flare.addColorStop(0, "rgba(255,245,220,0.28)"); flare.addColorStop(1, "rgba(255,245,220,0)");
  ctx.fillStyle = flare; ctx.fillRect(flareX - 110, 70, 220, 220);
  for (let i = 0; i < 110; i++) {
    const gx = (i * 193 + index * 47) % w;
    const gy = (i * 127 + index * 31) % h;
    ctx.fillStyle = `rgba(255,255,255,${0.025 + (i % 3) * 0.012})`;
    ctx.fillRect(gx, gy, 1, 1);
  }

  // Ground plane with animated perspective streaks.
  ctx.fillStyle = "rgba(2,6,16,0.86)";
  ctx.beginPath(); ctx.moveTo(0, h * .76);
  ctx.lineTo(w, h * .76); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  ctx.strokeStyle = "rgba(180,210,255,0.18)"; ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const x = ((i * 170 + progress * 230) % (w + 200)) - 100;
    ctx.beginPath(); ctx.moveTo(w / 2, h * .76); ctx.lineTo(x, h); ctx.stroke();
  }

  // Animated foreground atmosphere adds depth between the camera and the hero.
  for (let i = 0; i < 24; i++) {
    const drift = (progress * (action === "run" ? 260 : 110) + i * 97) % (w + 80);
    const x = w - drift;
    const y = (i * 83 + Math.sin(progress * 6 + i) * 24) % h;
    ctx.fillStyle = `rgba(220,235,255,${0.08 + (i % 4) * 0.035})`;
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 4 : 2, 0, Math.PI * 2); ctx.fill();
  }

  // Animated original hero silhouette with a more expressive action cycle.
  const stride = action === "run" ? 42 : action === "fight" ? 30 : 21;
  const step = Math.sin(progress * Math.PI * (action === "run" ? 6 : 4)) * stride;
  const heroX = w * .5 + Math.sin(progress * Math.PI * 2) * (cameraMode === "tracking" ? 8 : action === "run" ? 42 : 22);
  const heroY = h * .76 + (action === "fly" ? -65 - Math.sin(progress * Math.PI * 2) * 22 : cameraMode === "low-angle" ? 24 : 0);
  ctx.save();
  ctx.translate(heroX, heroY);
  ctx.shadowColor = mood === "tense" ? "rgba(255,90,75,0.58)" : "rgba(125,190,255,0.48)";
  ctx.shadowBlur = 24;
  const bodyLean = action === "run" ? -0.12 : action === "fight" ? Math.sin(progress * Math.PI * 4) * 0.09 : Math.sin(progress * Math.PI * 2) * 0.025;
  ctx.rotate(bodyLean);
  // A flowing cape creates a visible motion cue for the lead character.
  if (action !== "fly") {
    ctx.fillStyle = anime ? "rgba(35,35,65,0.94)" : "rgba(9,14,28,0.96)";
    ctx.beginPath(); ctx.moveTo(-25, -108); ctx.quadraticCurveTo(-82 - Math.sin(progress * 10) * 18, -78, -74 - Math.sin(progress * 8) * 22, -8); ctx.lineTo(-8, -42); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath(); ctx.ellipse(0, 8, 86, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = anime ? "#17172a" : "#080b16";
  ctx.beginPath(); ctx.arc(0, -150, anime ? 34 : 30, 0, Math.PI * 2); ctx.fill();
  if (anime) { ctx.fillStyle = "#f1c7a4"; ctx.beginPath(); ctx.ellipse(0,-149,23,28,0,0,Math.PI*2); ctx.fill(); ctx.fillStyle="#25243a"; ctx.fillRect(-25,-174,50,13); ctx.fillStyle="#ffffff"; ctx.fillRect(-13,-153,7,5); ctx.fillRect(6,-153,7,5); }
  ctx.fillRect(-35, -116, 70, 112);
  ctx.fillStyle = anime ? (index % 2 ? "#d95d75" : "#397fc5") : chineseCinema ? (index % 2 ? "#b83d32" : "#c79a43") : africanCinema ? (index % 2 ? "#c47a32" : "#397b55") : (index % 2 ? "#9e443d" : "#294c78");
  ctx.beginPath(); ctx.moveTo(-35, -108); ctx.lineTo(0, -120); ctx.lineTo(35, -108); ctx.lineTo(28, -35); ctx.lineTo(-28, -35); ctx.fill();
  ctx.strokeStyle = "#080b16"; ctx.lineWidth = 22; ctx.lineCap = "round";
  const armLift = action === "fly" ? -58 : action === "fight" ? -42 : -22;
  ctx.beginPath(); ctx.moveTo(-25, -103); ctx.lineTo(-48, armLift + step); ctx.lineTo(-65, action === "fight" ? -82 : -22 - step); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(25, -103); ctx.lineTo(48, armLift - step); ctx.lineTo(65, action === "fight" ? -82 : -22 + step); ctx.stroke();
  ctx.lineWidth = 25;
  if (action !== "fly") {
    ctx.beginPath(); ctx.moveTo(-18, -38); ctx.lineTo(-22 + step, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -38); ctx.lineTo(22 - step, 5); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-18,-38); ctx.lineTo(-48,8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,-38); ctx.lineTo(48,8); ctx.stroke();
  }
  ctx.restore();
  ctx.shadowBlur = 0;

  // Scene title card and readable captions.
  // Cinematic letterbox bars and a restrained lens vignette frame every shot.
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.fillRect(0, 0, w, 22);
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillStyle = anime ? "rgba(12,18,42,0.68)" : "rgba(0,0,0,0.48)"; ctx.fillRect(48, 42, w - 96, 145);
  ctx.fillStyle = "#f7e9c8"; ctx.font = "bold 19px Arial";
  ctx.fillText(`BRASSAY STUDIOS  •  ${(cameraMode || "wide").toUpperCase()} CAMERA`, 78, 80);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 42px Arial";
  ctx.fillText((scene.title || `Scene ${index + 1}`).slice(0, 45), 78, 133);
  ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = "21px Arial";
  const line = (scene.description || title).replace(/\\s+/g, " ");
  ctx.fillText(line.slice(0, 94), 78, h - 64);
  ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.font = "16px Arial";
  ctx.fillText(`SCENE 0${index + 1}   •   ${String(Math.floor(progress * 100)).padStart(2, "0")}%`, 78, h - 28);
  // Subtle cinematic lower-frame vignette keeps attention on the action.
  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.72);
  vignette.addColorStop(0, "rgba(0,0,0,0)"); vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vignette; ctx.fillRect(-camera, 0, w, h);

  // Gentle fade between scene boundaries.
  const fade = Math.min(1, progress * 7, (1 - progress) * 7);
  if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(-camera, 0, w, h); }
  ctx.restore();
}

export default function InstantMovieMaker({ title, idea, genre, style, scenes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [quality, setQuality] = useState<"540p" | "720p" | "1080p">("720p");
  const profiles = { "540p": { width: 960, height: 540, fps: 20, bitrate: 1800000 }, "720p": { width: 1280, height: 720, fps: 20, bitrate: 3500000 }, "1080p": { width: 1920, height: 1080, fps: 24, bitrate: 6000000 } } as const;
  const shotPlan = useMemo(() => planBrassayShots({ prompt: idea, scenes }), [idea, scenes]);

  async function renderMovie() {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setError("Your browser does not support video recording. Open BRASSAY in the latest Chrome browser on Android.");
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) { setError("This phone could not start the movie renderer."); return; }
    const usableShots = shotPlan.length ? shotPlan : planBrassayShots({ prompt: idea });
    const shotDurations = usableShots.map(shot => shot.durationSeconds * 1000);
    const total = shotDurations.reduce((sum, duration) => sum + duration, 0);
    if (!usableShots.length || !Number.isFinite(total) || total <= 0 || shotDurations.some(duration => !Number.isFinite(duration) || duration <= 0)) {
      setError("BRASSAY could not create a valid shot timeline. Add a movie idea and try again.");
      return;
    }
    // Paint a real opening frame before MediaRecorder starts. This avoids recording
    // an unpainted/black canvas as the first WebM frame on slower Android phones.
    const openingShot = usableShots[0];
    drawMovieFrame(ctx, canvas.width, canvas.height, {
      title: openingShot.title,
      description: `${openingShot.description} ${openingShot.environment} ${openingShot.action} ${openingShot.camera} ${openingShot.mood}`
    }, 0, 0, title, style);
    const profile = profiles[quality];
    const stream = canvas.captureStream(profile.fps);
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) { stream.getTracks().forEach(track => track.stop()); setError("WebM recording is not supported by this browser."); return; }
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: profile.bitrate });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => { setError("Movie recording failed. Try again with fewer scenes."); setBusy(false); stream.getTracks().forEach(track => track.stop()); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "brassay-first-cut.webm"; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      stream.getTracks().forEach(track => track.stop());
      setBusy(false); setStatus(`Your ${quality} BRASSAY Cinematic V2 animatic has been rendered and downloaded. Camera direction and scene motion are procedurally animated; this is not photorealistic AI footage.`);
    };
    setBusy(true); setError(""); setStatus("Rendering your BRASSAY animated movie locally. Keep this page open.");
    recorder.start(500);
    const start = performance.now();
    const frame = (now: number) => {
      const elapsed = now - start;
      let sceneIndex = 0;
      let sceneStart = 0;
      while (sceneIndex < shotDurations.length - 1 && elapsed >= sceneStart + shotDurations[sceneIndex]) {
        sceneStart += shotDurations[sceneIndex];
        sceneIndex++;
      }
      const shot = usableShots[sceneIndex];
      const progress = Math.min(1, Math.max(0, (elapsed - sceneStart) / shotDurations[sceneIndex]));
      const shotScene = {
        title: shot.title,
        description: `${shot.description} ${shot.environment} ${shot.action} ${shot.camera} ${shot.mood}`,
        camera: shot.camera,
        environment: shot.environment,
        action: shot.action,
        mood: shot.mood
      };
      drawMovieFrame(ctx, canvas.width, canvas.height, shotScene, sceneIndex, progress, title, style);
      if (elapsed >= total) { recorder.stop(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  return <section className="mt-8 rounded-2xl border border-emerald-700 bg-slate-900 p-5 sm:p-7">
    <p className="text-xs font-bold tracking-[0.25em] text-emerald-300">BRASSAY CINEMATIC ENGINE V2 • LOCAL RENDERING</p>
    <h2 className="mt-2 text-2xl font-black">Create an actual movie video</h2>
    <p className="mt-2 text-sm leading-6 text-slate-300">BRASSAY Cinematic Engine V2 adds varied camera moves (wide, push-in, tracking, orbit and low-angle), layered environments, animated action silhouettes, moving light beams, lens flare, subtle film grain, character rim lighting, cinematic framing and scene fades. It remains a procedural 2D animatic—not photorealistic AI footage or trained character animation. No paid AI API or cloud GPU is used.</p>
    <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4">
      <h3 className="font-bold text-emerald-200">BRASSAY shot plan • {shotPlan.length} shots</h3>
      <p className="mt-1 text-xs text-slate-400">Automatically planned from your movie prompt and storyboard.</p>
      <ol className="mt-3 space-y-2">
        {shotPlan.map(shot => <li key={shot.index} className="rounded-lg bg-slate-900 p-3 text-sm">
          <div className="font-semibold text-white">{String(shot.index).padStart(2, "0")}. {shot.title}</div>
          <div className="mt-1 text-xs text-slate-300">{shot.environment} • {shot.action} • {shot.camera} • {shot.mood} • {shot.durationSeconds}s</div>
          <p className="mt-1 text-xs text-slate-400">{shot.description}</p>
        </li>)}
      </ol>
    </div>
    <label className="mt-5 block text-sm font-semibold text-slate-200">Export resolution
      <select value={quality} onChange={event => setQuality(event.target.value as "540p" | "720p" | "1080p")} disabled={busy} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
        <option value="540p">540p — fastest on Android</option>
        <option value="720p">720p — recommended balance</option>
        <option value="1080p">1080p — high quality, slower rendering</option>
      </select>
    </label>
    <canvas ref={canvasRef} width={profiles[quality].width} height={profiles[quality].height} className="mt-5 aspect-video w-full rounded-xl border border-slate-700 bg-slate-950" />
    <button onClick={renderMovie} disabled={busy || !idea.trim()} className="mt-4 w-full rounded-xl bg-emerald-600 px-5 py-4 font-bold text-white disabled:opacity-50">{busy ? "Rendering your movie on this phone…" : "CREATE AND DOWNLOAD MOVIE VIDEO"}</button>
    {status && <p role="status" className="mt-3 rounded-lg bg-emerald-950 p-3 text-sm text-emerald-200">{status}</p>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
    <p className="mt-3 text-xs text-slate-500">Output: {profiles[quality].width} × {profiles[quality].height} WebM at {profiles[quality].fps} fps. 720p is the recommended balance; choose 540p if your Android phone slows down or overheats. 1080p uses more memory, battery and processing time. Rendering stays on your device and uses no paid video API or cloud GPU.</p>
  </section>;
}
