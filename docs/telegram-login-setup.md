# TabrikUz: Telegram orqali kirish

Telegram Login Widget foydalanuvchini Telegram imzosi bilan tasdiqlaydi. Imzo serverda tekshiriladi; brauzerga bot tokeni berilmaydi. Kirishdan keyin 30 kunlik, `HttpOnly` sessiya yaratiladi. Sessiya xeshlari, Telegram profili va saqlangan tabriklar Supabase’da RLS yoqilgan jadvallarda saqlanadi; jadvallarga faqat serverdagi `service_role` kaliti kira oladi.

## Vercel sozlamalari

TabrikUz Vercel loyihasining **Settings → Environment Variables** bo‘limida quyidagilar bo‘lishi kerak:

- `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` — bot username, `@` belgisiz.
- `TELEGRAM_BOT_TOKEN` — BotFather bergan token; faqat server muhiti uchun.
- `NEXT_PUBLIC_SUPABASE_URL` — mavjud Supabase loyiha URL’i.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key.
- `SUPABASE_SECRET_KEY` (yoki eski `SUPABASE_SERVICE_ROLE_KEY`) — faqat server uchun maxfiy kalit.

Ularni **Production** va kerak bo‘lsa **Preview** muhitlarida saqlang. Token va secret kalitlarni repoga, brauzer env’iga yoki chatga yozmang. Muhit variables qo‘shilgach, Vercel deployment’ni qayta build qilish kerak.

## BotFather sozlamasi

1. BotFather’da botingiz mavjudligini tekshiring va username’ini Vercel’dagi `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` bilan bir xil kiriting.
2. BotFather’dagi `/setdomain` orqali `tabriklar.vercel.app` domenini shu botga biriktiring.
3. Telegram Login Widget ushbu domen uchun faollashganini tekshiring.

Saytni o‘z domeningizga o‘tkazsangiz, BotFather’da yangi domenni ham sozlang. Bu qadamlar bajarilmaguncha status API login tugmasini ko‘rsatmaydi yoki Telegram’ga ulanish rad etiladi.

## Ishlash tartibi

- Odatdagi web sahifada Telegram Login Widget ishlaydi.
- Telegram Mini App ichida, Telegram `initData`-sini server tekshirgach sessiya avtomatik yaratiladi.
- `GET /api/account`, `/api/account/cards` va `/api/account/activity` Telegram sessiyasini taniydi. Saqlangan tabriklar `/api/account/cards` orqali Telegram hisobiga bog‘lanadi.
- Mavjud Google va email/parol kirish yo‘llari ham saqlanib qoladi; har bir provayderning saqlangan tabriklari o‘z hisobiga tegishli.

Bu login Telegram foydalanuvchi ID’sini alohida hisob sifatida ishlatadi. Google/email hisoblari bilan avtomatik birlashtirish qilinmaydi; birlashtirish uchun ikkala hisob egasi tomonidan alohida tasdiqlangan account-linking bosqichi kerak.
