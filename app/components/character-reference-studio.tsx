"use client";

import { useRef, useState } from "react";

export default function CharacterReferenceStudio() {
  const [name, setName] = useState("Astra");
  const [appearance, setAppearance] = useState("A brave young guardian with expressive eyes and an athletic build");
  const [wardrobe, setWardrobe] = useState("Midnight-blue protective coat with silver trim");
  const [style, setStyle] = useState("hollywood");
  const [personality, setPersonality] = useState("Calm, determined and compassionate");
  const [message, setMessage] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);
  const styleDescriptions: Record<string, string> = {
    worldwide: "Worldwide cinema and animation, drawing respectfully from film traditions across Africa, Asia, Europe, the Americas, the Middle East, the Caribbean and Oceania; use a cohesive, original visual language",
    hollywood: "North American and Hollywood cinematic live-action realism",
    african: "African cinema aesthetics, culturally grounded in the chosen African community and setting",
    european: "European cinema aesthetics",
    latin: "Latin American cinema aesthetics",
    middleeast: "Middle Eastern cinema aesthetics",
    southasian: "South Asian cinema aesthetics",
    eastasian: "East Asian cinema aesthetics, including Japanese, Chinese and Korean traditions",
    southeastasian: "Southeast Asian cinema aesthetics",
    caribbean: "Caribbean cinema aesthetics",
    indigenous: "Indigenous cinema aesthetics, grounded in the specific community and with respectful cultural accuracy"
  };
  const prompt = [
    "Original film character reference sheet.",
    "Visual style: " + (styleDescriptions[style] || styleDescriptions.worldwide),
    "Character: " + name,
    "Appearance: " + appearance,
    "Wardrobe: " + wardrobe,
    "Personality: " + personality,
    "Show front, side and three-quarter views with identical facial features, body proportions, hairstyle and costume. Full-body production turnaround, neutral studio background, no text or watermark."
  ].join("\n");

  function downloadSheet() {
    if (!svgRef.current) return;
    const source = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (name || "brassay-character").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() + "-reference.svg";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("SVG character reference sheet downloaded.");
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setMessage("Reusable image prompt copied.");
    } catch {
      setMessage("Copy is unavailable. Select the prompt text below.");
    }
  }

  const accent = style === "african" ? "#4ade80" : style === "eastasian" ? "#fbbf24" : style === "latin" ? "#f0abfc" : style === "worldwide" ? "#67e8f9" : "#a5b4fc";
  return <section className="space-y-5 rounded-2xl border border-cyan-800 bg-slate-900 p-5 sm:p-7">
    <div>
      <h2 className="text-xl font-bold text-cyan-200">BRASSAY Character Reference Studio</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Create character concepts inspired by cinema traditions worldwide. Choose a region or worldwide blend. This version creates a vector concept sheet and reusable prompt; it is not neural AI image synthesis.</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Character name<input value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"/></label>
      <label className="text-sm font-semibold">Visual style<select value={style} onChange={e => setStyle(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"><option value="worldwide">Worldwide cinema — all regions</option><option value="hollywood">North American / Hollywood</option><option value="african">African cinema</option><option value="european">European cinema</option><option value="latin">Latin American cinema</option><option value="middleeast">Middle Eastern cinema</option><option value="southasian">South Asian cinema</option><option value="eastasian">East Asian — Japanese, Chinese, Korean</option><option value="southeastasian">Southeast Asian cinema</option><option value="caribbean">Caribbean cinema</option><option value="indigenous">Indigenous cinema traditions</option></select></label>
      <label className="text-sm font-semibold sm:col-span-2">Appearance<textarea value={appearance} onChange={e => setAppearance(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"/></label>
      <label className="text-sm font-semibold sm:col-span-2">Wardrobe<textarea value={wardrobe} onChange={e => setWardrobe(e.target.value)} rows={2} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"/></label>
      <label className="text-sm font-semibold sm:col-span-2">Personality<input value={personality} onChange={e => setPersonality(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"/></label>
    </div>
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
      <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" className="w-full">
        <defs><linearGradient id="brassay-bg" x2="1" y2="1"><stop stopColor="#0b1224"/><stop offset="1" stopColor="#302044"/></linearGradient></defs>
        <rect width="900" height="560" fill="url(#brassay-bg)"/>
        <text x="42" y="48" fill={accent} fontSize="15" fontWeight="bold" letterSpacing="4">BRASSAY STUDIOS • CHARACTER BIBLE</text>
        <text x="42" y="105" fill="white" fontSize="42" fontWeight="bold">{name || "Unnamed character"}</text>
        <rect x="42" y="140" width="310" height="365" rx="20" fill="#101a30" stroke={accent}/>
        <circle cx="197" cy="260" r="68" fill="#c28d72"/>
        <path d="M130 250 Q132 165 200 175 Q270 175 264 255 L235 220 Q185 195 145 240Z" fill="#171827"/>
        <path d="M160 268 Q177 258 188 269 M205 269 Q220 258 236 268" fill="none" stroke="#20202b" strokeWidth="7" strokeLinecap="round"/>
        <path d="M185 305 Q198 317 212 305" fill="none" stroke="#7c3f43" strokeWidth="5"/>
        <path d="M125 390 Q195 330 270 390 L315 470 L80 470Z" fill="#23365c" stroke={accent} strokeWidth="3"/>
        <text x="197" y="490" textAnchor="middle" fill="white" fontSize="12">VECTOR CONCEPT ONLY</text>
        <text x="395" y="165" fill={accent} fontSize="18" fontWeight="bold">APPEARANCE</text>
        <foreignObject x="395" y="180" width="455" height="100"><div xmlns="http://www.w3.org/1999/xhtml" style={{color:"white",font:"20px Arial",lineHeight:1.4}}>{appearance}</div></foreignObject>
        <text x="395" y="320" fill={accent} fontSize="18" fontWeight="bold">WARDROBE</text>
        <foreignObject x="395" y="335" width="455" height="70"><div xmlns="http://www.w3.org/1999/xhtml" style={{color:"white",font:"20px Arial"}}>{wardrobe}</div></foreignObject>
        <text x="395" y="440" fill={accent} fontSize="18" fontWeight="bold">PERSONALITY</text>
        <foreignObject x="395" y="455" width="455" height="65"><div xmlns="http://www.w3.org/1999/xhtml" style={{color:"white",font:"18px Arial"}}>{personality}</div></foreignObject>
      </svg>
    </div>
    <div className="flex flex-wrap gap-3">
      <button onClick={downloadSheet} className="rounded-xl bg-cyan-700 px-5 py-3 font-bold text-white">Download character sheet (SVG)</button>
      <button onClick={copyPrompt} className="rounded-xl border border-cyan-700 px-5 py-3 font-bold text-cyan-200">Copy image prompt</button>
    </div>
    <label className="block text-sm font-semibold">Reusable image prompt<textarea readOnly value={prompt} rows={6} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs leading-5 text-slate-200"/></label>
    {message && <p role="status" className="rounded-lg bg-emerald-950 p-3 text-sm text-emerald-200">{message}</p>}
  </section>;
}
