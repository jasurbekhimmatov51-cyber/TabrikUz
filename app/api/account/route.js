import account from '../../../lib/legacy-account.cjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
async function handler(request){
  const url=new URL(request.url), headers=new Headers(); let status=200, response;
  const req={query:Object.fromEntries(url.searchParams),headers:Object.fromEntries(request.headers),method:request.method};
  const res={setHeader(k,v){headers.delete(k);for(const value of Array.isArray(v)?v:[v])headers.append(k,String(value));return res},status(n){status=n;return res},json(data){response=Response.json(data,{status,headers});return response},redirect(n,destination){headers.set('Location',destination);response=new Response(null,{status:n,headers});return response}};
  try{await account(req,res);return response||Response.json({error:'Server javobi olinmadi'},{status:500})}catch{return Response.json({error:'Hisob xizmati ishlamayapti'},{status:503})}
}
export const GET=handler; export const POST=handler;
