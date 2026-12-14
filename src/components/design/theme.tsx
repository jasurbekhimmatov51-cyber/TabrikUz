"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Nunito } from "next/font/google";
import { Moon, Sun } from "lucide-react";
import ui from "./system.module.css";

const nunito = Nunito({subsets:["latin","latin-ext"], weight:"900", display:"swap", variable:"--nunito"});
const storageKey = "tabrikuz:color-mode";
type Mode = "dark" | "light";

export function Theme({children}:{children:ReactNode}) {
  const [mode, setMode] = useState<Mode>("light");
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let value: string | null = null;
      try { value = localStorage.getItem(storageKey); } catch {}
      setMode(value === "dark" || value === "light" ? value : media.matches ? "dark" : "light");
    }
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function toggle() {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    try {localStorage.setItem(storageKey, next);} catch {}
  }
  return <div className={nunito.variable+" "+ui.root} data-mode={mode}>
    <div className={ui.container}>
      <div className={ui.bar}>
        <span className={ui.heading}>Tabrik<span style={{color:"var(--accent)"}}>Uz</span></span>
        <button type="button" className={ui.chip} onClick={toggle} aria-label="Qorong‘i rejim" aria-pressed={mode==="dark"}>
          {mode==="dark"?<Sun size={18}/>:<Moon size={18}/>} {mode==="dark"?"Yorug‘":"Qorong‘i"}
        </button>
      </div>
      {children}
    </div>
  </div>;
}

export function Ikat() {
  const id = "ikat"+useId().replace(/[^a-z0-9_-]/gi,"");
  return <svg className={ui.pattern} aria-hidden="true">
    <defs><pattern id={id} width="84" height="24" patternUnits="userSpaceOnUse">
      <path d="M0 12h9l8-5v3l8-8 8 8V7l8 5-8 5v-3l-8 8-8-8v3l-8-5zm50 0 8-6 6 6-6 6z" fill="currentColor"/>
      <path d="M19 12l6-5 6 5-6 5zm48 0 6-5 6 5-6 5z" fill="var(--spark)"/>
    </pattern></defs>
    <rect width="100%" height="100%" fill={"url(#"+id+")"}/>
  </svg>;
}

export function Suzani() {
  return <svg aria-hidden="true" className={ui.flower} viewBox="-140 -140 280 280">
    <circle r="128" fill="none" stroke="currentColor" strokeDasharray="1 7" strokeWidth="4" strokeLinecap="round"/>
    {Array.from({length:12},(_,i)=><g key={i} transform={"rotate("+i*30+")"}>
      <path d="M0-42Q-42-78 0-117Q42-78 0-42Z" fill={i%2?"var(--spark)":"currentColor"}/>
      <path d="M0-60Q-18-85 0-100Q18-85 0-60Z" fill="var(--tint)"/>
      <path d="M0-56V-90" stroke="currentColor" strokeWidth="2"/>
      <circle cy="-111" r="4" fill="var(--card)" transform="rotate(15)"/>
    </g>)}
    <circle r="48" fill="var(--card)" stroke="currentColor" strokeWidth="3"/>
    {Array.from({length:8},(_,i)=><ellipse key={i} cy="-23" rx="8" ry="17" transform={"rotate("+i*45+")"} fill="currentColor"/>)}
    <circle r="12" fill="var(--spark)" stroke="var(--card)" strokeWidth="3"/>
  </svg>;
}
