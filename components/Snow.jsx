'use client';
// Deterministic positions keep SSR and client hydration identical.
export default function Snow(){return <div className="snow" aria-hidden="true">{Array.from({length:36},(_,i)=><i key={i} style={{left:`${(i*37.73)%100}%`,animationDuration:`${8+(i%7)*2}s`,animationDelay:`-${(i*3.13)%17}s`,width:`${2+i%5}px`,height:`${2+i%5}px`}}/>)}</div>}
