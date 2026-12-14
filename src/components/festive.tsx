"use client"
import { useState, useRef, useEffect, type ReactNode, type CSSProperties } from "react"
import { Gift, Mail, Volume2, VolumeX } from "lucide-react"
import { languagePath, type Locale } from "@/lib/catalog"
import css from "./festive.module.css"

type EventName = "created" | "viewed"
const counter = "tabrik-count-v1"
function local() {
  try {
    const data = JSON.parse(localStorage.getItem(counter) || "{}")
    return {created:Number(data.created)||0, viewed:Number(data.viewed)||0}
  } catch { return {created:0,viewed:0} }
}
export function count(action:EventName) {
  const data = local()
  data[action]++
  try { localStorage.setItem(counter, JSON.stringify(data)) } catch {}
  void fetch("/api/greeting-summary",{method:"POST",body:action,keepalive:true})
    .catch(()=>null).finally(()=>window.dispatchEvent(new Event(counter)))
}

export function Totals() {
  const [stats,set] = useState<{created:number;viewed:number;local:boolean}>()
  useEffect(()=>{
    let version=0
    async function refresh() {
      const id=++version
      const result=await fetch("/api/greeting-summary",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null)
      if(id===version) set(result && Number.isSafeInteger(result.created) && Number.isSafeInteger(result.viewed)
        ? {...result, local:false} : {...local(), local:true})
    }
    void refresh()
    window.addEventListener(counter,refresh)
    return ()=>{version++;window.removeEventListener(counter,refresh)}
  },[])
  if(!stats) return null
  return <section className={css.stats}><span>{stats.local?"Shu brauzerda":"TabrikUz · hisob boshlanganidan beri"}</span>
    <span><b>{stats.created}</b> yaratilgan tabrik</span><span><b>{stats.viewed}</b> ko‘rish</span></section>
}

export function useTune() {
  const audio=useRef<AudioContext|null>(null)
  const timer=useRef<number|undefined>(undefined)
  const [playing,set]=useState(false)
  const [error,warn]=useState(false)
  function stop() {
    window.clearInterval(timer.current)
    const old=audio.current
    audio.current=null
    if(old) void old.close().catch(()=>{})
  }
  useEffect(()=>stop,[])
  async function toggle() {
    if(audio.current){stop();set(false);return}
    warn(false)
    try {
      const ctx=new AudioContext()
      audio.current=ctx
      await ctx.resume()
      if(audio.current!==ctx) return
      function phrase() {
        const start=ctx.currentTime
        ;[72,76,79,84,81,79,76,74,69,72,76,79,77,74,71,67].forEach((note,i)=>{
          const osc=ctx.createOscillator(), gain=ctx.createGain(), at=start+i*.36
          osc.frequency.value=440*2**((note-69)/12)
          gain.gain.setValueAtTime(0,at)
          gain.gain.linearRampToValueAtTime(.065,at+.025)
          gain.gain.exponentialRampToValueAtTime(.0001,at+1.15)
          osc.connect(gain).connect(ctx.destination)
          osc.start(at);osc.stop(at+1.2)
        })
      }
      phrase()
      timer.current=window.setInterval(phrase,5760)
      set(true)
    } catch {stop();set(false);warn(true)}
  }
  return {playing,toggle,error}
}

export const spoken=["","Bayramingiz muborak! Sizga baxt, sog‘lik va omad tilayman!","Yangi yilingiz muborak! Orzularingiz ro‘yobga chiqsin!"]
export function SpokenWish({index}:{index:number}){
  const [fallback,show]=useState(false)
  useEffect(()=>{if("speechSynthesis" in window)window.speechSynthesis.getVoices()},[])
  useEffect(()=>()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel()},[])
  if(!spoken[index])return null
  function play(){
    try {
      const synth=window.speechSynthesis
      const utterance=new SpeechSynthesisUtterance(spoken[index])
      utterance.lang="uz-UZ"
      const voice=synth.getVoices().find(v=>v.lang.startsWith("uz"))
      if(voice)utterance.voice=voice
      else show(true)
      utterance.onerror=()=>show(true)
      synth.cancel();synth.speak(utterance)
    } catch{show(true)}
  }
  return <div><button type="button" className={css.launch} onClick={play}>▶ Audio-tilak</button>
    {fallback&&<p role="status">Ovoz qurilmaga bog‘liq. {spoken[index]} ♫ Musiqani yoqishingiz mumkin.</p>}</div>
}
export function surprise(raw:unknown) {
  return raw==="gift" || raw==="letter" ? raw : "none"
}
export function Reveal({children,card,mode="none",wish=0,sound=false,cloud=false}:{
  children:ReactNode;card:{recipient:string;sender:string;templateId:string;locale:Locale; musicUrl?:string|null}
  mode?:string;wish?:number;sound?:boolean;cloud?:boolean
}) {
  const [options,change]=useState(cloud?null:{mode,sound,wish})
  const [opened,open]=useState(false)
  const seen=useRef(false)
  const tune=useTune()
  const music=useRef<HTMLAudioElement>(null)
  const [custom,setCustom]=useState(false)
  const [failed,fail]=useState(false)
  const playing=custom||tune.playing
  function toggle(){
    if(music.current && !failed){
      if(custom) music.current.pause()
      else void music.current.play().catch(()=>fail(true))
    } else void tune.toggle()
  }
  useEffect(()=>{
    if(cloud) {
      const q=new URLSearchParams(location.search)
      change({wish:Number(q.get("wish")),mode:surprise(q.get("reveal")),sound:q.get("sound")==="1"})
    }
  },[cloud])
  const visible=!!options && (options.mode==="none"||opened)
  useEffect(()=>{
    if(visible&&!seen.current){seen.current=true;count("viewed")}
  },[visible])
  if(!options) return null
  const q=new URLSearchParams({reply:card.templateId,to:card.sender,from:card.recipient})
  const uz=card.locale==="uz", ru=card.locale==="ru"
  return <>
    {card.musicUrl&&<audio ref={music} src={card.musicUrl} loop preload="none" onPlay={()=>setCustom(true)} onPause={()=>setCustom(false)} onError={()=>{fail(true);setCustom(false)}}/>}
    <button type="button" className={css.sound} aria-pressed={playing} onClick={toggle}>
      {playing?<Volume2 size={18}/>:<VolumeX size={18}/>}
      {tune.error?"Audio mavjud emas":failed?"Zaxira musiqa":uz?"Musiqa":ru?"Музыка":"Music"}
    </button>
    {!visible?<button className={css.seal} onClick={()=>{open(true);if(options.sound&&!playing) toggle()}}>
      {options.mode==="letter"?<Mail/>:<Gift/>}
      {uz?"Sovg‘ani ochish uchun bosing":ru?"Открыть подарок":"Tap to unwrap"}
    </button>:<>
      {opened&&<div className={css.burst} aria-hidden="true">{Array.from({length:72},(_,i)=>{
        const angle=i*Math.PI/12,r=82+((i*37)%93)
        return <i key={i} style={{left:[22,76,49][i%3]+"%",top:[34,42,24][i%3]+"%",background:["#ffd38c","#ff92bd","#a7f4ff","#fff"][i%4],
          "--x":Math.cos(angle)*r+"px","--y":Math.sin(angle)*r+"px",animationDelay:Math.floor(i/24)*.17+"s"} as CSSProperties}/>
      })}</div>}
      {children}
      <SpokenWish index={options.wish}/>
      <a className={css.reply} href={languagePath(card.locale)+"#"+q}>{uz?"Men ham javob tabrigi yuboraman":ru?"Отправить ответное поздравление":"Send a greeting back"}</a>
    </>}
  </>
}
