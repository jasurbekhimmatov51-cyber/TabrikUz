'use client';
import {useEffect,useState} from 'react';
import Receiver from './Receiver.jsx';
import Link from 'next/link';
export default function LocalReceiver(){const [card,setCard]=useState(null);const [error,setError]=useState(false);useEffect(()=>{try{const data=JSON.parse(decodeURIComponent(location.hash.slice(1)));if(!data||typeof data.sender!=='string'||typeof data.recipient!=='string'||typeof data.message!=='string'||!data.sender.trim()||!data.recipient.trim()||!data.message.trim())throw Error();setCard({sender:data.sender.slice(0,40),recipient:data.recipient.slice(0,40),message:data.message.slice(0,500),theme:['aurora','midnight','gold','rose'].includes(data.theme)?data.theme:'aurora'});}catch{setError(true)}},[]);return card?<Receiver card={card} slug=""/>:<section className="section"><h1>{error?'Tabrik topilmadi.':'Tabrik ochilmoqda…'}</h1>{error&&<Link className="button" href="/create">Yangi tabrik yaratish</Link>}</section>}
