(()=>{
if(customElements.get('tabrik-video'))return
class Movie extends HTMLElement{
 static observedAttributes=['info','link']
 constructor(){
  super()
  const root=this.attachShadow({mode:'open'})
  root.innerHTML=`<style>
 :host{display:block;min-width:0;margin:18px 0;color:#f7f6ff;font:14px/1.5 system-ui}
 *{box-sizing:border-box}section{background:radial-gradient(ellipse at 10% 0%,#383362,transparent 70%),#141831;border:1px solid #ffffff26;border-radius:24px;padding:clamp(14px,3vw,24px)}
 header,nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 b{font-size:21px}small{color:#96efdf;font-weight:700;letter-spacing:1px}
 fieldset{border:0;padding:0;margin:16px 0;display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:0}
 label{min-width:0;color:#d5d8f0}select,button,a{display:block;font:600 14px system-ui;border:1px solid #ffffff30;border-radius:13px;background:#242844;color:white;text-align:center;padding:12px 8px;min-height:46px;cursor:pointer;text-decoration:none}
 select{width:100%;margin-top:6px}button,a{flex:1 1 130px}button:hover,a:hover{filter:brightness(1.16)}
 #go{background:linear-gradient(115deg,#d4c4ff,#85efdf);color:#151933}#tg{background:#11659c}
 p{margin:10px 0;color:#d0d5ed;font-size:13px}video{width:100%;max-height:420px;background:#090919;border-radius:16px;margin:12px 0}
 [hidden]{display:none!important}progress{width:100%;accent-color:#86eadc}
 </style><section><header><b>Video studiya</b><small>✦ TABRIKUZ</small></header>
 <fieldset><label>Davomiyligi<select id="seconds"><option value="10">10 s · Tez</option><option value="20" selected>20 s · Sokin</option><option value="30">30 s · Sekin</option></select></label>
 <label>Video o‘lchami<select id="ratio"><option value="1280">9:16 · Story</option><option value="720">1:1 · Post</option><option value="405">16:9 · Keng</option></select></label>
 <label>Animatsiya<select id="fx"><option>Mayin qor</option><option>Oltin uchqun</option><option>Yulduzlar</option></select></label>
 <label>Yozuv<select id="font"><option value="Georgia">Klassik</option><option value="Arial">Zamonaviy</option></select></label></fieldset>
 <nav><button id="go">▶ Video yaratish</button><a id="tg" hidden target="_blank" rel="noopener noreferrer">Telegram ↗</a></nav>
 <p id="hint"></p><progress hidden max="1"></progress><p role="status"></p>
 <div hidden><video controls playsinline></video><nav><a id="save">↓ Yuklab olish</a><button id="send">Faylni ulashish</button></nav></div></section>`
  this.q=s=>root.querySelector(s)
  this.q('#go').onclick=()=>this.stop?this.stop():this.make()
  this.q('fieldset').onchange=()=>this.clear()
  this.q('#send').onclick=async()=>{try{await navigator.share({files:[this.file]})}catch(e){if(e.name!=='AbortError')this.say('Faylni yuklab olib, Telegram orqali yuboring.')}}
 }
 connectedCallback(){this.sync()}
 disconnectedCallback(){this.clear()}
 attributeChangedCallback(k){if(k==='info')this.clear();this.sync()}
 sync(){
  const a=this.q('#tg'),link=this.getAttribute('link')
  a.hidden=!link
  if(link)a.href='https://t.me/share/url?'+new URLSearchParams({url:link,text:'Siz uchun maxsus tabrik! ✨'})
  this.q('#hint').textContent=link?'Telegram tugmasi tabrik havolasini yuboradi. Videoni alohida fayl sifatida ulashing.':'Telegram orqali tabrik yuborish uchun avval havola yarating. Video ovozsiz yoziladi.'
 }
 say(t){this.q('[role=status]').textContent=t}
 clear(){
  this.stop?.()
  if(this.src)URL.revokeObjectURL(this.src)
  this.src=this.file=null
  this.q('div').hidden=true
  this.q('video').removeAttribute('src')
  this.q('video').load()
  this.say('')
 }
 async make(){
  this.clear()
  const q=this.q,d=JSON.parse(this.getAttribute('info')||'{}')
  if(!d.from?.trim()||!d.to?.trim()||!d.message?.trim())return this.say('Ismlar va tilakni to‘ldiring.')
  const canvas=document.createElement('canvas')
  if(!canvas.captureStream||!window.MediaRecorder)return this.say('Video yozish uchun yangilangan Chrome yoki Safari brauzerini sinab ko‘ring.')
  let cancelled=false,rec,stream,frame
  this.stop=()=>{cancelled=true;if(rec?.state==='recording')rec.stop()}
  q('fieldset').disabled=true
  q('#go').textContent='Bekor qilish'
  try{
   const w=canvas.width=720,h=canvas.height=+q('#ratio').value,ctx=canvas.getContext('2d'),seconds=+q('#seconds').value,fx=q('#fx').selectedIndex
   const still=document.createElement('canvas')
   still.width=w;still.height=h
   const x=still.getContext('2d'),bg=x.createLinearGradient(0,0,w,h)
   bg.addColorStop(0,d.color);bg.addColorStop(1,'#101327')
   x.fillStyle=bg;x.fillRect(0,0,w,h)
   x.strokeStyle='#ffedc477';x.strokeRect(18,18,w-36,h-36)
   x.textAlign='center';x.textBaseline='middle'
   function line(t,y,size,color='#fff',font='Arial'){
    x.font='bold '+size+'px '+font;x.fillStyle=color;x.fillText(t,w/2,y,w-90)
   }
   const gold='#ffe2a9'
   line('✦   T A B R I K U Z   ✦',h*.09,17,gold)
   if(this.photo){
    const im=new Image();im.src=this.photo;await im.decode()
    const s=Math.min(im.width,im.height),r=h*.054
    x.save();x.beginPath();x.arc(360,h*.19,r,0,Math.PI*2);x.clip()
    x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,360-r,h*.19-r,r*2,r*2);x.restore()
   }else line(d.icon||'✳',h*.19,Math.min(75,h*.11),gold)
   line(d.title,h*.31,Math.min(48,h*.09),gold,'Georgia')
   line('Aziz '+d.to+'!',h*.405,Math.min(34,h*.06))
   line('— '+d.from,h*.9,Math.min(29,h*.055),gold)
   let lines,size=Math.min(36,Math.floor(h*.053))
   for(;size>=10;size--){
    x.font=size+'px '+q('#font').value;lines=['']
    for(const word of d.message.trim().split(/\s+/)){
     let i=lines.length-1
     if(lines[i]&&x.measureText(lines[i]+' '+word).width>600){lines.push('');i++}
     if(lines[i])lines[i]+=' '
     for(const ch of word){if(x.measureText(lines[i]+ch).width>600){lines.push('');i++}lines[i]+=ch}
    }
    if(lines.length*size*1.32<h*.37)break
   }
   x.fillStyle='#fff'
   lines.forEach((t,i)=>x.fillText(t,360,h*.645+(i-(lines.length-1)/2)*size*1.32))
   function draw(p){
    ctx.drawImage(still,0,0)
    for(let i=0;i<80;i++){
     const u=(i*.61803)%1,t=p*2*Math.PI+i,y=((i*.372+p*(fx===1?-1:1)+2)%1)*h
     ctx.globalAlpha=(.5+.35*Math.sin(t*2))*(u>.08&&u<.92?.38:1)
     ctx.fillStyle=fx?'#ffdf99':'white'
     if(fx===2){ctx.font='19px Georgia';ctx.fillText('✦',u*w,(i*.372%1)*h)}
     else{ctx.beginPath();ctx.arc(u*w+10*Math.sin(t),y,1+i%4,0,Math.PI*2);ctx.fill()}
    }
    ctx.globalAlpha=1
   }
   if(cancelled)return
   draw(0);stream=canvas.captureStream(24)
   const type=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
   rec=new MediaRecorder(stream,type?{mimeType:type}:{})
   const chunks=[],bar=q('progress')
   bar.hidden=false;bar.value=0
   this.say('Video yozilmoqda. Shu oynada qoling.')
   await new Promise((resolve,reject)=>{
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    rec.onstop=resolve;rec.onerror=reject;rec.start()
    const start=performance.now()
    function tick(now){
     if(cancelled||rec.state!=='recording')return
     const p=Math.min(1,(now-start)/(seconds*1000))
     draw(p);bar.value=p
     if(p>=1)rec.stop();else frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
   })
   if(cancelled)return
   if(!chunks.length)throw Error()
   const mime=chunks[0].type.split(';')[0]||type?.split(';')[0]||'video/webm'
   this.file=new File(chunks,'TabrikUz.'+(mime.includes('mp4')?'mp4':'webm'),{type:mime})
   this.src=URL.createObjectURL(this.file)
   q('video').src=q('#save').href=this.src;q('#save').download=this.file.name
   q('#send').hidden=!navigator.canShare?.({files:[this.file]})
   q('div').hidden=false;this.say('Video tayyor. '+(q('#send').hidden?'Yuklab olib Telegram’da yuboring.':'Ulashishda Telegram’ni tanlang.'))
  }catch{this.say('Video yozilmadi. Boshqa brauzerda qayta urinib ko‘ring.')}
  finally{
   cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop())
   if(cancelled)this.say('Yozish bekor qilindi.')
   this.stop=null;q('progress').hidden=true;q('fieldset').disabled=false;q('#go').textContent='▶ Video yaratish'
  }
 }
}
customElements.define('tabrik-video',Movie)
})()