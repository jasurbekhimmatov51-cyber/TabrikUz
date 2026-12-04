'use client';
export default function ErrorPage({reset}){return <section className="glass error"><h1>Ulanishda xatolik.</h1><p>Server vaqtincha javob bermayapti. Qayta urinib ko‘ring.</p><button className="button" onClick={reset}>Qayta urinish</button></section>}
