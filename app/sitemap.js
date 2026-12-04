import {siteUrl} from '../lib/site.mjs';
export default function sitemap(){return ['/','/create'].map(p=>({url:siteUrl()+p,changeFrequency:'weekly'}));}
