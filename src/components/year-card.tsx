"use client"
import {useRef,useState,useEffect} from "react"
import {downloadGreeting,exportGreetingImage,type CardArtwork} from "@/lib/export-card"
import {count} from "./festive"
import css from "./festive.module.css"

const samples=["2026 menga sabr va jasoratni o‘rgatdi.","Yangi yilda oilamiz tinch bo‘lsin!","2027 — orzular ro‘yobga chiqadigan yil!","Har tong yaxshi xabardan boshlansin!","Bu yil yangi shaharlarni kashf etaman."]
const themes=[
  ["Tun","#130e33","#533678","#ffd894"],["Zumrad","#052b33","#0d635e","#ffe1a7"],["Atirgul","#460e31","#a13959","#fff1bf"]
]
function paint(canvas:HTMLCanvasElement,lines:string[],theme:number){
  const c=canvas.getContext("2d")
  if(!c) throw Error()
  const [,dark,light,gold]=themes[theme]
  const bg=c.createRadialGradient(540,230,15,540,440,1050)
  bg.addColorStop(0,light);bg.addColorStop(1,dark)
  c.fillStyle=bg;c.fillRect(0,0,1080,1350)
  c.strokeStyle=gold;c.fillStyle=gold
  for(const pad of [38,49]) c.strokeRect(pad,pad,1080-pad*2,1350-pad*2)
  for(let i=0;i<104;i++){
    const x=70+(i*283)%940,y=65+(i*137)%1220
    if(y>400&&y<1180&&x>94&&x<986)continue
    c.beginPath();c.arc(x,y,i%4+1,0,Math.PI*2);c.fill()
  }
  c.textAlign="center";c.textBaseline="middle"
  c.font="bold 32px Georgia";c.fillText("✦   Y A N G I   Y I L   ✦",540,146)
  c.font="italic 230px Georgia";c.fillText("2027",530,315)
  const wishes=lines.map(x=>x.trim()).filter(Boolean)
  wishes.forEach((line,i)=>{
    const y=440+(i+.5)*710/wishes.length
    c.fillStyle=gold;c.font="bold 29px Georgia";c.fillText("—  0"+(i+1)+"  —",540,y-87)
    c.font="48px Georgia";c.fillStyle="#fffaf3"
    const rows:string[]=[]
    let row=""
    for(const word of line.split(/\s+/)){
      if(row&&c.measureText(row+" "+word).width>860){rows.push(row);row=""}
      row+=(row?" ":"")+word
    }
    rows.push(row)
    const step=Math.min(57,164/rows.length)
    c.font=Math.min(48,Math.floor(step*.85))+"px Georgia"
    rows.forEach((t,j)=>c.fillText(t,540,y+24+(j-(rows.length-1)/2)*step,865))
  })
  c.fillStyle=gold;c.font="italic 36px Georgia";c.fillText("TabrikUz",540,1230)
}
function png(canvas:HTMLCanvasElement){
  return new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(),"image/png"))
}
export async function story(art:CardArtwork){
  const img=await createImageBitmap(await exportGreetingImage(art))
  try{
    const canvas=document.createElement("canvas")
    canvas.width=1080;canvas.height=1920
    const c=canvas.getContext("2d")
    if(!c)throw Error()
    const bg=c.createLinearGradient(0,0,0,1920)
    bg.addColorStop(0,"#482445");bg.addColorStop(1,"#120d20")
    c.fillStyle=bg;c.fillRect(0,0,1080,1920)
    c.drawImage(img,0,285,1080,1350)
    c.fillStyle="#ffe2ac";c.textAlign="center";c.font="italic 48px Georgia"
    c.fillText("✦   TabrikUz   ✦",540,170)
    c.fillText("✧  ✦  ✧",540,1790)
    downloadGreeting(await png(canvas),"tabrik-story.png")
  }finally{img.close()}
}
export function YearCard(){
  const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null)
  const [lines,update]=useState([samples[0],samples[1],""])
  const [theme,choose]=useState(0)
  const [note,say]=useState("")
  const last=useRef("")
  const valid=lines.filter(s=>s.trim()).length>=2
  useEffect(()=>{
    try{if(canvas.current)paint(canvas.current,lines,theme);say("")}catch{say("Karta chizilmadi. Boshqa brauzerda sinang.")}
  },[lines,theme])
  async function save(share:boolean){
    if(!canvas.current||!valid)return
    try{
      const file=new File([await png(canvas.current)],"tabrik-2027.png",{type:"image/png"})
      if(share&&navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file]});say("Karta ulashildi!")
      }else{
        downloadGreeting(file,file.name);say(share?"PNG yuklandi. Uni ilovadan yuboring.":"PNG yuklandi!")
      }
      const key=JSON.stringify([theme,lines])
      if(last.current!==key){last.current=key;count("created")}
    }catch(e){say(e instanceof DOMException&&e.name==="AbortError"?"Ulashish bekor qilindi.":"PNG yuklash tugmasini qayta sinang.")}
  }
  return <>
    <button className={css.launch} onClick={()=>dialog.current?.showModal()}>✦ 2027ga Maxsus Karta</button>
    <dialog ref={dialog} className={css.year} aria-label="2027ga Maxsus Karta">
      <button className={css.exit} aria-label="Yopish" onClick={()=>dialog.current?.close()}>×</button>
      <div className={css.layout}>
        <canvas width={1080} height={1350} ref={canvas} aria-label="2027 karta ko‘rinishi"/>
        <div><h2>2027ga Maxsus Karta</h2><p>2–3 ta tilak yoki yil xulosasini yozing.</p>
          {lines.map((line,i)=><label key={i}>{i+1}. Tilak
            <select aria-label="Tayyor tilak" value="" onChange={e=>update(lines.map((s,j)=>i===j?e.target.value:s))}>
              <option value="" disabled>Tanlash</option>{samples.map(s=><option key={s}>{s}</option>)}
            </select>
            <input value={line} placeholder="Tilagingiz…" maxLength={64} onChange={e=>update(lines.map((s,j)=>i===j?e.target.value:s))}/>
          </label>)}
          {themes.map(([name],i)=><button key={name} aria-pressed={theme===i} onClick={()=>choose(i)}>{name}</button>)}
          <div><button disabled={!valid} onClick={()=>void save(false)}>PNG yuklash</button>
          <button disabled={!valid} onClick={()=>void save(true)}>Ulashish</button></div><p role="status">{note}</p>
        </div>
      </div>
    </dialog>
  </>
}
