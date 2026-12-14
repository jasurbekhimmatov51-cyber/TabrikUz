"use client";

import {useState} from "react";
import {Snowflake, Flower2, MoonStar, CakeSlice, Heart, Gift, Sparkles, Crown, Check} from "lucide-react";
import {Theme, Ikat, Suzani} from "@/components/design/theme";
import ui from "@/components/design/system.module.css";

const options = [
  {key:"winter", name:"Yangi yil", Icon:Snowflake, line:"Yangi yil qalbingizga iliqlik olib kelsin!"},
  {key:"navruz", name:"Navro‘z", Icon:Flower2, line:"Bahor bilan xonadoningizga quvonch kirsin!"},
  {key:"eid", name:"Hayit", Icon:MoonStar, line:"Hayit ayyomingiz muborak bo‘lsin!"},
  {key:"birthday", name:"Tug‘ilgan kun", Icon:CakeSlice, line:"Tug‘ilgan kuningiz muborak! Har kuningiz quvonchga to‘lsin."},
  {key:"wedding", name:"To‘y", Icon:Heart, line:"Baxtingiz butun, mehringiz bir umr bo‘lsin!"},
  {key:"thanks", name:"Minnatdorchilik", Icon:Gift, line:"Yaxshiligingiz uchun chin qalbimdan rahmat!"},
];

export default function Demo(){
  const [index,choose]=useState(-1);
  const [name,edit]=useState("");
  const active=options[index];
  return <Theme><main className={ui.stack}>
    <section data-feast={active?.key??"all"} className={ui.banner}>
      <Suzani/>
      <div className={ui.stack}>
        <p className={ui.kicker}>Dizayn namunasi · {active?.name??"Barcha bayramlar"}</p>
        <h1 className={ui.title}>Har bir bayramga o‘zgacha tabrik</h1>
        <p className={ui.copy}>Rang va naqshlarni sinash uchun quyidan bayramni tanlang.</p>
        <div className={ui.row}>
          <button type="button" className={ui.button} onClick={()=>choose((index+1)%options.length)}><Sparkles size={19}/> Keyingi mavzu</button>
          <button type="button" className={ui.quiet} onClick={()=>{choose(-1);edit("")}}>Tiklash</button>
        </div>
      </div>
    </section>
    <div role="group" aria-label="Bayram mavzulari" className={ui.grid}>
      {options.map(({key,name,Icon},i)=><button className={ui.tile} type="button" key={key} data-feast={key} aria-pressed={index===i} onClick={()=>choose(i)}>
        <Icon size={34} aria-hidden="true"/><span>{index===i&&<Check size={16} style={{display:"inline"}}/>} {name}</span>
      </button>)}
    </div>
    <section data-feast={active?.key??"all"} className={ui.card}>
      <div className={ui.bar}>
        <h2 className={ui.heading}>Tilak namunasi</h2>
        <span className={ui.badge}><Crown size={16}/> Premium</span>
      </div>
      <label className={ui.stack}>Kimga?
        <input className={ui.field} placeholder="Masalan, Gʻuncha" maxLength={70} value={name} onChange={e=>edit(e.target.value)}/>
      </label>
      <Ikat/>
      <p className={ui.letter} lang="uz">{name.trim()||"Gʻuncha"}, {active?.line??"Oʻz uyingizda doim shodlik, mehr va quvonch bo‘lsin!"}</p>
    </section>
  </main></Theme>;
}
