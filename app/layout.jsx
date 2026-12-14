import './globals.css';
import Link from 'next/link';
import Snow from '../components/Snow.jsx';
import {siteUrl} from '../lib/site.mjs';
export const metadata = {
  metadataBase: new URL(siteUrl()),
  applicationName: 'TabrikUz',
  title: 'TabrikUz',
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined },
};
export default function Layout({children}){return <html lang="uz"><body><Snow/><header className="shell topbar"><Link href="/" className="logo"><span>✳</span> Tabrik<b>Uz</b></Link><nav aria-label="Asosiy menyu" className="flex items-center gap-4"><Link href="/">Bosh sahifa</Link><a href="/studio.html" className="legacy-nav">Barcha bayramlar</a><Link href="/create" className="button small-button">Tabrik yaratish ↗</Link></nav></header><main className="shell relative z-10">{children}</main><footer className="shell footer"><span>TabrikUz · 2027</span><span>Quvonchni ulashing!</span></footer></body></html>}
