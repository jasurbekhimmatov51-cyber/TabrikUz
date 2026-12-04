import {siteUrl} from '../lib/site.mjs';
export default function robots(){return {rules:{userAgent:'*',allow:'/'},sitemap:`${siteUrl()}/sitemap.xml`};}
