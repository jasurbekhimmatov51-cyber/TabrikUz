import {cache} from 'react';
import {notFound} from 'next/navigation';
import {getCard} from '../../../lib/db.mjs';
import {cardMeta} from '../../../lib/core.mjs';
import {siteUrl} from '../../../lib/site.mjs';
import Receiver from '../../../components/Receiver.jsx';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const load=cache(getCard);
export async function generateMetadata({params}){const {slug}=await params;const card=await load(slug);if(!card)return {title:'Tabrik topilmadi',robots:{index:false,follow:false}};const m=cardMeta(card);const url=`${siteUrl()}/t/${slug}`,image=`${siteUrl()}/api/og/${slug}`;return {title:m.title,description:m.description,alternates:{canonical:url},robots:{index:false,follow:false,noarchive:true},openGraph:{title:m.title,description:m.description,siteName:'TabrikUz',type:'website',url,images:[{url:image,width:1200,height:630,alt:m.title}]},twitter:{card:'summary_large_image',title:m.title,description:m.description,images:[image]}};}
export default async function Greeting({params}){const {slug}=await params;const card=await load(slug);if(!card)notFound();return <Receiver card={card} slug={slug}/>}
