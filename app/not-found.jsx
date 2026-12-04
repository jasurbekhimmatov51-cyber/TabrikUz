import Link from 'next/link';
export default function NotFound(){return <section className="glass error"><h1>Tabrik topilmadi.</h1><p>Havola noto‘g‘ri, o‘chirilgan yoki 30 kunlik muddati tugagan bo‘lishi mumkin.</p><Link href="/create" className="button">Yangi tabrik yaratish ↗</Link></section>}
