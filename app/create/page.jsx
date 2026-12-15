import Editor from '../../components/Editor.jsx';
import {pageMetadata} from '../../lib/site.mjs';

export const metadata = pageMetadata(
  '/create', 'Ism bilan Yangi yil tabrigi yaratish | TabrikUz',
  'Kimga va kimdan ekanini yozing, tilak va rang tanlang. Qor animatsiyasi bilan shaxsiy Yangi yil tabriknomasi yarating va havolasini ulashing.',
  ['ismli tabrik', 'onlayn tabrik yaratish', 'Yangi yil tabriknomasi', 'animatsiyali tabrik']
);
export default function Create(){return <section className="section"><div className="eyebrow">02 / TABRIK STUDIYASI</div><h1 className="page-title">Video va tabrik yaratish.</h1><p className="lead mb-8">Tilak yozing, uslub tanlang va videoni shu yerda tayyorlang.</p><Editor/></section>}
