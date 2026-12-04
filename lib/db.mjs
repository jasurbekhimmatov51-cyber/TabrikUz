import pg from 'pg';
import {createSlug,createToken,hash,SLUG,rateKey} from './core.mjs';
const {Pool}=pg;
let pool;
function db(){
  if(!process.env.DATABASE_URL) throw new Error('Database is not configured');
  if(!pool) pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:5000,idleTimeoutMillis:10000,statement_timeout:5000});
  return pool;
}
export class RateError extends Error {}
export async function saveCard(d,ip){
  const secret=process.env.RATE_LIMIT_SECRET;
  if(!secret || secret.length<32) throw new Error('RATE_LIMIT_SECRET is not configured');
  const c=await db().connect();
  try {
    await c.query('begin');
    // Both counters are stored atomically. Global limit also caps abuse when
    // forwarded addresses are unavailable or not trustworthy.
    const bucket=Math.floor(Date.now()/60000);
    for(const [scope,limit] of [['global',120],['ip:'+rateKey(ip,secret),12]]){
      const r=await c.query(`insert into tabrikuz.rate_limits(bucket,scope,count) values($1,$2,1)
        on conflict(bucket,scope) do update set count=tabrikuz.rate_limits.count+1 returning count`,[bucket,scope]);
      if(r.rows[0].count>limit){await c.query('rollback');throw new RateError();}
    }
    const token=createToken();
    for(let n=0;n<5;n++){
      const slug=createSlug();
      const result=await c.query(`insert into tabrikuz.cards(slug,sender,recipient,message,theme,show_name_in_preview,delete_hash)
        values($1,$2,$3,$4,$5,$6,$7) on conflict(slug) do nothing returning slug`,[slug,d.sender,d.recipient,d.message,d.theme,d.showName,hash(token)]);
      if(result.rowCount){await c.query('commit');return {slug,deleteToken:token};}
    }
    throw new Error('Slug generation failed');
  }catch(e){await c.query('rollback').catch(()=>{});throw e;}finally{c.release();}
}
export async function getCard(slug){
  if(typeof slug!=='string'||!SLUG.test(slug))return null;
  const r=await db().query(`select slug,sender,recipient,message,theme,show_name_in_preview from tabrikuz.cards where slug=$1 and expires_at>now()`,[slug]);
  return r.rows[0]||null;
}
export async function removeCard(slug,token){
  if(typeof slug!=='string'||!SLUG.test(slug)||typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return false;
  const r=await db().query('delete from tabrikuz.cards where slug=$1 and delete_hash=$2',[slug,hash(token)]);
  return r.rowCount===1;
}
