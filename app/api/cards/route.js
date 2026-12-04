import {validate,InputError} from '../../../lib/core.mjs';
import {saveCard,removeCard,RateError} from '../../../lib/db.mjs';
import {siteUrl} from '../../../lib/site.mjs';
export const runtime='nodejs';
const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
async function body(req){
  if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new InputError('JSON kerak.');
  const reader=req.body?.getReader();if(!reader)throw new InputError('Ma’lumot kerak.');
  let length=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>8192){await reader.cancel();throw new InputError('Ma’lumot juda katta.');}chunks.push(value);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new InputError('JSON noto‘g‘ri.');}
}
function allowed(req){const origin=req.headers.get('origin');return !origin||origin===siteUrl()||origin===new URL(req.url).origin;}
export async function POST(req){
  try{
    if(!allowed(req))return json({error:'Ruxsat yo‘q.'},403);
    const d=validate(await body(req));
    const ip=process.env.VERCEL==='1'?(req.headers.get('x-vercel-forwarded-for')||'unknown').split(',')[0].trim():'local';
    const card=await saveCard(d,ip);
    return json({...card,url:`${siteUrl()}/t/${card.slug}`},201);
  }catch(e){if(e instanceof InputError)return json({error:e.message},400);if(e instanceof RateError)return json({error:'So‘rovlar ko‘paydi. Bir daqiqadan keyin urinib ko‘ring.'},429,{'Retry-After':'60'});return json({error:'Server yoki baza hozir ishlamayapti.'},503);}
}
export async function DELETE(req){
  try{if(!allowed(req))return json({error:'Ruxsat yo‘q.'},403);const d=await body(req);return await removeCard(d?.slug,d?.token)?json({ok:true}):json({error:'Tabrik topilmadi yoki o‘chirish kaliti noto‘g‘ri.'},404);}catch(e){return e instanceof InputError?json({error:e.message},400):json({error:'Server bilan aloqa yo‘q.'},503);}
}
