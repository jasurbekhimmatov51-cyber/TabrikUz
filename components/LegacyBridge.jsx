'use client';
import {useEffect} from 'react';
export default function LegacyBridge(){useEffect(()=>{const p=new URLSearchParams(location.search);if(location.hash.startsWith('#g=')||['#home','#templates','#create','#library','#profile','#admin','#help'].includes(location.hash)||(p.has('kimdan')&&p.has('kimga')))location.replace('/studio.html'+location.search+location.hash)},[]);return null}
