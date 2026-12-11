# TabrikUz — Quvonchni ulashing!

TabrikUz turli bayram va tadbirlar uchun shaxsiy tabrik yaratish va ulashish ilovasi. Next.js App Router, React, Tailwind CSS, GSAP va Three.js interfeysni, Next.js’ning Node.js marshrutlari va Supabase esa server qismini tashkil qiladi. O‘zbekcha sahifa `/`, ruscha `/ru`, inglizcha `/en` manzilida ochiladi.

## Ishga tushirish

Node.js 22 yoki keyingi versiyasi va npm kerak. Arxivni ochib, ushbu papkada buyruqlarni bajaring.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Brauzerda `http://localhost:3000` manzilini oching. API kalitlarisiz bepul shablonlar, matnni tahrirlash, mahalliy tabrik takliflari, PNG va animatsion video eksporti hamda havola yaratish ishlaydi. Video eksporti `Canvas.captureStream()` va `MediaRecorder`’ni qo‘llaydigan brauzerni talab qiladi. Format brauzerga qarab MP4 yoki WebM bo‘ladi. Yaratilgan rasm va video brauzerda tayyorlanadi. Havolani boshqa qurilmaga yuborish uchun ilova o‘sha qurilmadan ham ochiladigan manzilda ishlashi kerak.

Bayram tortidagi shamlarni tugma orqali yoki mikrofon bilan puflab o‘chirsa bo‘ladi. Mikrofon faqat ruxsat berilgach HTTPS yoki `localhost` orqali ishlaydi. Ovoz shu qurilmada tahlil qilinadi. Shar tutish o‘yini 15 soniya davom etadi va sensor, sichqoncha yoki klaviatura bilan o‘ynaladi. Ikkala bayram tajribasi bepul.

## Integratsiyalar

`.env.example` mavjud sozlamalar ro‘yxatini beradi. Maxfiy qiymatlar mahalliy ishda `.env.local` fayliga, Vercel’da loyiha sozlamalarining **Environment Variables** bo‘limiga kiritiladi. `NEXT_PUBLIC_` prefiksli qiymatlar brauzer orqali ko‘rinadi. [Vercel sozlamalari](https://vercel.com/docs/environment-variables)

| Xizmat | Kerakli sozlamalar | Kalitlar berilmagandagi holat |
| --- | --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` yoki `SUPABASE_SERVICE_ROLE_KEY`. SQL migratsiyalari ham kerak. | Bulutda saqlash, markaziy statistika va admin paneldagi ma’lumotlar mavjud bo‘lmaydi. |
| Google orqali kirish | Supabase’da Google provayderi, Google OAuth Client ID hamda Client Secret va ruxsat etilgan callback manzillari. | Google orqali hisobga kirish o‘chiq turadi. |
| OpenAI yoki Gemini | `OPENAI_API_KEY` yoki `GEMINI_API_KEY`. Modelni `OPENAI_MODEL` yoki `GEMINI_MODEL` orqali tanlash mumkin. | Matn tayyor tabrik variantlaridan tuziladi. |
| Telegram Mini App | BotFather sozlamasida ommaviy HTTPS manzil, server uchun `TELEGRAM_BOT_TOKEN`, Mini App’ga havola uchun `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`. | Oddiy Telegram ulashish havolasi mavjud. Mini App’dagi ishga tushirish ma’lumotini tekshirish uchun bot tokeni kerak. |
| Premium yordam boti | Ota-ona/vasiy boshqaradigan alohida bot: `NEXT_PUBLIC_PREMIUM_TELEGRAM_USERNAME`, `TELEGRAM_PREMIUM_BOT_TOKEN`, `TELEGRAM_PREMIUM_WEBHOOK_SECRET`, `TELEGRAM_PREMIUM_ADMIN_CHAT_ID`, `TELEGRAM_PREMIUM_WEBHOOK_READY=true`. | Barcha qiymatlar tekshirilmaguncha Premium oynasida bot tugmasi ko‘rinmaydi. Bot to‘lov olmaydi. |
| Payme Business | `PAYME_ENV`, `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, Supabase service key va Google orqali kirish. | Premium rejasi ko‘rinadi; merchant sozlamalari to‘liq bo‘lmaguncha checkout o‘chiq turadi. |
| Google AdSense | `NEXT_PUBLIC_ADS_ENABLED=true`, `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT`, AdSense’da tasdiqlangan sayt. | Reklama joyi va AdSense skripti yuklanmaydi. |
| Google Search Console | Sayt domeni `NEXT_PUBLIC_SITE_URL` orqali beriladi. HTML meta teg orqali tasdiqlash uchun ixtiyoriy `GOOGLE_SITE_VERIFICATION`. | SEO sahifa metama’lumotlari mavjud. Google’da indeksatsiya holati Search Console’da tekshiriladi. |

`GET /api/status` Supabase, Google, statistika, AI va Payme checkout konfiguratsiyasi holatini ko‘rsatadi. Merchant callback kassada to‘g‘ri sozlanganini va to‘lovni tegishli provayder hisobida alohida sinash kerak.

### Supabase va Google OAuth

1. Supabase loyihasini yarating. `supabase/migrations/` ichidagi SQL fayllarni nomi bo‘yicha ketma-ket SQL Editor’da qo‘llang. CLI allaqachon tegishli loyihaga bog‘langan bo‘lsa, `npx supabase db push` bu migratsiyalarni qo‘llaydi.
2. Supabase API sozlamalaridagi URL va publishable kalitni muhitga kiriting. Statistikani yozish, admin so‘rovlari va to‘lovlarni tasdiqlash uchun server secret kalitini ham kiriting.
3. Google Cloud’da **Web application** turidagi OAuth mijozini yarating. Amaldagi production uchun **Authorized JavaScript origins** qiymati `https://tabriklar.vercel.app`. **Authorized redirect URIs** ro‘yxatiga Supabase’ning Google sozlamalarida ko‘rsatilgan `https://<project-ref>.supabase.co/auth/v1/callback` manzilini kiriting. Client ID va Client Secret qiymatlarini Supabase’ning **Authentication → Providers → Google** bo‘limiga kiriting.
4. Supabase’ning **Authentication → URL Configuration** bo‘limida amaldagi **Site URL** qiymati `https://tabriklar.vercel.app`. **Redirect URLs** ro‘yxatiga `https://tabriklar.vercel.app/auth/callback` manzilini qo‘shing. Mahalliy muhitni tekshirish uchun `http://localhost:3000/auth/callback` manzilini qo‘shish mumkin.
5. Sayt Supabase’dagi Google provayderi holatini 30 soniyaga keshlaydi. Sozlamalarni saqlagach, sahifani yangilang va Google orqali kirish hamda chiqishni tekshiring. `GOOGLE_AUTH_ENABLED=false` qo‘yilgan bo‘lsa, Google tugmasi o‘chiq qoladi. [Supabase’ning Google OAuth qo‘llanmasi](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

Admin panel `/admin` manzilida. Tayinlanadigan foydalanuvchi avval Google orqali kiradi. So‘ng operator SQL Editor’da uning `Authentication → Users` bo‘limidagi tekshirilgan UUID qiymatini quyidagi so‘rovga qo‘yadi. Rol serverda `app_metadata` orqali tekshiriladi.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = '<tasdiqlangan-foydalanuvchi-uuid>'::uuid;
```

Rol tayinlangach hisobdan chiqib, qayta kiring. Panel Supabase’da qabul qilingan ilova voqealari, foydalanuvchilar va to‘lovlar bo‘yicha jamlanmalarni ko‘rsatadi. Saqlangan tabriklar qator darajasidagi ruxsatlar orqali egasiga bog‘lanadi.

Bulutli tabrik yaratish uchun Google orqali hisobga kirish, Supabase server kaliti va migratsiyalar orqali yaratiladigan `greeting-media` xususiy Storage bucket’i kerak. Supabase tabrik matnini, ochilish vaqtini va ishtirokchilar tilaklarini saqlaydi. Foto, musiqa va ovoz birga 4 MB gacha bo‘lishi mumkin. Foto uchun JPEG, PNG va WebP (2 MB gacha), musiqa va ovoz uchun MP3, M4A, AAC, OGG, WebM va WAV (musiqa 3 MB gacha, ovoz 2 MB gacha) qabul qilinadi. Tabrik havolasiga ega mehmon belgilangan vaqtdan so‘ng uni ko‘ra oladi. Guruh tabrigiga hissa qo‘shish uchun alohida taklif havolasi ishlatiladi. Vaqti belgilangan guruh tabrigida hissa qo‘shish tabrik ochilganda tugaydi.

Ochilish vaqti kelasi 366 kun ichidan tanlanadi. Bir tabrik 16 tagacha qo‘shimcha tilak qabul qiladi. Bir hisob 24 soat ichida 10 tagacha yangi bulutli tabrik va jami 100 tagacha bulutli tabrik yarata oladi. Media fayllarga vaqtinchalik imzolangan manzillar tabrik ochilgach beriladi.

### AI matni

Server `/api/generate` orqali OpenAI yoki Gemini’dan tabrik matni so‘raydi. Ikkala kalit mavjud bo‘lsa, OpenAI birinchi ishlatiladi. Provayder mavjud bo‘lmasa yoki javob qaytarmasa, xizmat tayyor tabrik variantiga o‘tadi. AI so‘rovida matn yaratish uchun kiritilgan maydonlar tanlangan provayderga yuboriladi.

### Telegram Mini App

1. BotFather’da botning **Configure Mini App** sozlamalariga ilovaning ommaviy HTTPS manzilini kiriting va **Enable Mini App** ni faollashtiring.
2. Bot username’ini `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, tokenni `TELEGRAM_BOT_TOKEN` qiymatiga yozing. Token serverda `initData` imzosini tekshiradi.
3. `https://t.me/<bot_username>?startapp` orqali Telegram ilovasida Mini App’ni oching. Telegram ichidagi holat hamda tabrik ulashishni tekshiring. [Telegram Mini Apps](https://core.telegram.org/bots/webapps)

Veb-saytdagi Payme to‘lovi Telegram Mini App ichida o‘chiq. Ilova ichida raqamli xizmat sotish uchun Telegram Stars integratsiyasi kerak. [Telegram Stars talablari](https://core.telegram.org/bots/payments-stars)

### Premium yordam boti

Bu bot faqat Premium savollarini qabul qilib, ota-ona yoki vasiy boshqaradigan Telegram chatiga uzatadi. U karta, parol, SMS-kod yoki telefon raqamini so‘ramaydi, to‘lov qabul qilmaydi va Premium’ni o‘zi faollashtirmaydi. Sayt botga yuborilgan savol, Telegram ismi, username (bo‘lsa) va chat ID’ni yordam chatiga uzatadi; ilova bazasida yozishmalarni saqlamaydi. Botni yaratish va ishga tushirishni ota-ona yoki vasiy bajarsin.

1. Ota-ona yoki vasiy o‘z Telegram hisobida rasmiy `@BotFather`’ni ochib `/newbot` yuborsin. Sayt uchun alohida nom va username tanlasin. Bot tokenini hech kimga yubormasin; tokenni faqat Vercel’dagi maxfiy environment variable maydoniga kiritsin.
2. Vercel Production’da `TELEGRAM_PREMIUM_BOT_TOKEN` va `NEXT_PUBLIC_PREMIUM_TELEGRAM_USERNAME` qiymatlarini kiriting. Maxfiy webhook kaliti uchun 24–256 belgidan iborat tasodifiy harflar/raqamlardan iborat qiymat yarating va `TELEGRAM_PREMIUM_WEBHOOK_SECRET`’ga qo‘ying. `TELEGRAM_PREMIUM_ADMIN_CHAT_ID`’ni hozircha bo‘sh qoldiring.
3. Ota-ona/vasiy o‘z shaxsiy kompyuterida tokenni mahalliy `.env.local` fayliga kiritsin. Mahalliy fayl Git’ga kiritilmasligini `.gitignore` ta’minlaydi. `NEXT_PUBLIC_SITE_URL` amaldagi HTTPS sayt manzili bo‘lsin. Terminalda `npm run telegram:premium:admin-id` ishga tushiring; skript bir martalik kod chiqaradi. Shu kodni faqat ota-ona/vasiy botga yuborsin. Skript mos javobdan keyin chat ID’ni faqat terminalda chiqaradi; uni Vercel’dagi `TELEGRAM_PREMIUM_ADMIN_CHAT_ID` maxfiy maydoniga kiriting. Kod yoki chat ID’ni bu chatga yubormang.
4. Token, webhook siri, yordam chat ID’i va ochiq bot username’i Vercel Production’da saqlanganidan so‘ng, shu token/webhook siri/site URL’i kiritilgan ota-ona/vasiy boshqaradigan shaxsiy muhitdan `npm run telegram:premium:webhook` ishga tushiring. Skript Telegram’ga faqat `message` webhook’ini ro‘yxatdan o‘tkazadi va token yoki webhook manzilini terminalda chiqarmaydi.
5. Webhook muvaffaqiyatli ro‘yxatdan o‘tgach Vercel Production’da `TELEGRAM_PREMIUM_WEBHOOK_READY=true` qiling va yangi production deployment yarating. `/api/status` dagi `telegramSupport` `true` bo‘lgandagina Premium oynasida bot havolasi ko‘rinadi.
6. Ota-ona/vasiy botni tekshirish uchun unga savol yuborsin va yordam chatiga kelganini tasdiqlasin. Javob berish formati: `/reply <chat_id> <javob matni>`. Botga kelgan maxfiy ma’lumotli xabarlar uzatilmaydi.

Hozir bot tokeni hamda vasiy boshqaradigan Telegram yordam chati sozlanmagan bo‘lsa, kod deploy qilingan taqdirda ham bot jonli ishlamaydi. Premium to‘lovlari ham Payme biznes kassasi to‘liq sozlanmaguncha qabul qilinmaydi.

### Premium to‘lovi

Premium saytdagi Payme Checkout orqali bir marta 10 000 so‘m turadi. Checkout summasi serverda 1 000 000 tiyin qilib belgilanadi; brauzerdan yuborilgan narx qabul qilinmaydi. Premium faqat Payme Merchant API `PerformTransaction` tasdig‘i bazada qayd etilgandan keyin ochiladi.

Payme sozlanmagan bo‘lsa va `NEXT_PUBLIC_PREMIUM_TELEGRAM_USERNAME` berilgan bo‘lsa, Premium oynasi foydalanuvchini kattalar boshqaradigan Telegram username’iga murojaat qilish uchun yuboradi. Bu aloqa havolasi to‘lov olmaydi va Premium’ni avtomatik yoqmaydi. Shaxsiy telefon raqamini yoki voyaga yetmagan foydalanuvchining shaxsiy username’ini ommaviy sahifaga qo‘ymang.

Payme Business’ning kassalari ro‘yxatdan o‘tgan yuridik bizneslar uchun. Sayt egasi 18 yoshga to‘lmagan bo‘lsa, merchant hisobi va bank hisobini ota-ona yoki vasiy biznes egasi sifatida boshqarishi kerak. Payme’ning [rasmiy Merchant API qo‘llanmasi](https://developer.help.paycom.uz/) bilan ro‘yxatdan o‘tish talablarini tekshiring. Karta raqami va Payme maxfiy kalitini saytga, chatga yoki kodga qo‘ymang.

1. Ota-ona yoki vasiy Payme Business’da biznes hisobini tasdiqlab, kassani ochsin va Merchant API secret key hamda merchant ID’ni o‘sha kabinetdan olsin.
2. Avval Vercel **Preview** muhitiga test qiymatlarini kiriting: `PAYME_ENV=test`, `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY`. Sayt URL’i va Supabase `SUPABASE_SECRET_KEY` ham Vercel Production’dagi kabi sozlangan bo‘lishi kerak.
3. Payme Business kassasidagi callback manzili sifatida `https://<domen>/api/billing/payme` ni kiriting. Merchant API HTTPS `POST` JSON-RPC so‘rovlarini qabul qiladi.
4. Sinov hisobida premium oynasidan checkout ochib, merchant kabinetining test kartasi bilan sinang. `CreateTransaction`, `PerformTransaction`, `CancelTransaction`, `CheckTransaction` va `GetStatement` javoblarini tekshiring. Sinovdan o‘tmaguncha test rejimini Production muhitida saqlang.
5. Ota-ona/vasiy merchant kabinetida live kassani tasdiqlagandan keyingina Production’dagi `PAYME_ENV=live` qilib, live ID va key’ni Vercel Environment Variables’ga kattalar o‘zlari kiritsin. Har safar environment variable o‘zgarganda yangi deployment kerak.

`GET /api/status` dagi `billing` checkout server sozlamalari va Supabase service key tayyor bo‘lgandagina `true` bo‘ladi. Merchant callback hali kassada sozlanmagan bo‘lsa, haqiqiy to‘lovlar va Premium berilishi to‘liq ishlamaydi. [Payme Merchant API](https://developer.help.paycom.uz/protokol-merchant-api/) · [To‘lovni boshlash](https://developer.help.paycom.uz/initsializatsiya-platezhey/)

### AdSense reklamalari

AdSense 18 yoshga to‘lgan nashriyotchi hisobini talab qiladi. Voyaga yetmagan sayt egasi uchun Google ota-ona yoki vasiyning o‘z hisobi orqali ariza berish imkonini ko‘rsatadi. [AdSense yosh talabi](https://support.google.com/adsense/answer/14230)

AdSense’ga saytni qo‘shing va tasdiqlang. Loyiha `NEXT_PUBLIC_ADSENSE_CLIENT` orqali `ca-pub-…` nashriyotchi identifikatorini, `NEXT_PUBLIC_ADSENSE_SLOT` orqali 10 xonali blok identifikatorini oladi. To‘g‘ri nashriyotchi identifikatori bilan `/ads.txt` Google uchun standart `DIRECT` yozuvini qaytaradi. Qo‘lda boshqariladigan bitta reklama bloki uchun AdSense **Auto ads** sozlamasini o‘chiq qoldiring. [Saytni tasdiqlash](https://support.google.com/adsense/answer/7584263) · [ads.txt qo‘llanmasi](https://support.google.com/adsense/answer/12171612)

`NEXT_PUBLIC_ADS_ENABLED=true` va to‘g‘ri identifikatorlar bilan reklama joyi ko‘rinadi. Google skripti faqat tashrifchi **Reklamani yuklash** tugmasini bosganidan keyin chaqiriladi. So‘rov shaxsiylashtirilmagan reklama bayrog‘i va Google’ning bolalar uchun yoshga oid sozlamasi bilan yuboriladi. Premium hisoblarda reklama joyi yashiriladi. Yevropa iqtisodiy zonasi, Buyuk Britaniya va Shveytsariyadagi joriy CMP talablarini AdSense hisobida sozlang. [Yoshga oid reklama sozlamasi](https://support.google.com/adsense/answer/3248194) · [Google CMP talablari](https://support.google.com/adsense/answer/13554116)

## Vercel va Google qidiruvi

Vercel panelida repozitoriyni **Next.js** loyihasi sifatida import qiling. `package.json` turgan katalogni **Root Directory** sifatida belgilang va kerakli muhit qiymatlarini **Environment Variables** bo‘limiga kiriting. `NEXT_PUBLIC_SITE_URL` ommaviy production domenining HTTPS originiga teng bo‘lsin. Ommaviy qiymatlar o‘zgarsa, yangi build va deploy talab qilinadi. Vercel Preview muhitida alohida test hisobi va kalitlarini ishlatish mumkin. [Vercel’dagi Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs)

Ilova lokalizatsiyalangan metama’lumotlar, canonical manzillar va tillar uchun muqobil havolalar, `robots.txt` hamda `sitemap.xml` yaratadi. Production domenini Google Search Console’da tasdiqlab, `sitemap.xml` yuboring. Indeksatsiya va qamrov holati Search Console’da ko‘rinadi. [Google sitemap qo‘llanmasi](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## GitHub va Vercel bilan ishlash

GitHub’dagi `TabrikUz` repozitoriyasida `main` branch’iga push qilinganda GitHub Actions `npm ci`, TypeScript tekshiruvi va production build’ni bajaradi. `.github/workflows/ci.yml` kalit talab qilmaydigan tekshiruv uchun sozlangan. Maxfiy sozlamalarni repozitoriyga yubormang.

Vercel loyihasi GitHub repozitoriyasiga ulanmaguncha push’lar production saytni avtomatik yangilamaydi. Ulanganidan keyin `main` production deployment, branch va pull requestlar preview deployment yaratadi. Avval Vercel CLI’da ayni loyihani tekshiring, so‘ng GitHub repozitoriyasini ulang. CLI muvaffaqiyatini deploymentlar ro‘yxatida tekshiring. Qo‘lda yuborilgan deploy ham shu production loyiha uchun ishlaydi.

## Mahalliy tekshiruv

```bash
npm run typecheck
npm run build
npm run start
```

Brauzerda shablon tanlash, matn tahriri, PNG va video faylini yuklash, ulashish URL manzili, Premium oynasi va til almashtirishni tekshiring. Integratsiyalar sozlangach, Google sessiyasi, foydalanuvchi saqlovlari va admin statistikasi, Telegram ishga tushirish ma’lumoti, Payme sandbox Merchant API callback hamda AdSense tasdiqlangan blokini mos hisoblarda tekshiring.

## Qidiruv tizimlariga qo‘shish

`public/sitemap.xml` bosh sahifa, maxfiylik sahifasi, uch til yo‘li va beshta bayram sahifasini sanab beradi. `public/robots.txt` qidiruv robotlariga saytni ko‘rishga ruxsat beradi va sitemap manzilini ko‘rsatadi. Qidiruv tizimlari indekslash vaqtini o‘zlari belgilaydi; sitemap yuborish yuqori o‘rinni kafolatlamaydi.

### Google Search Console

1. [Google Search Console](https://search.google.com/search-console/) xizmatida **URL prefix** property yarating va `https://tabriklar.vercel.app/` manzilini kiriting.
2. **HTML tag** tasdiqlash usulini tanlang. Meta teg ichidagi `content` qiymatini Vercel loyihasining **Settings → Environment Variables** bo‘limida `GOOGLE_SITE_VERIFICATION` nomi bilan, **Production** muhitiga kiriting. Faqat qiymatni saqlang, to‘liq meta tegni emas.
3. Production deploymentni yangilang va Search Console’da **Verify** tugmasini bosing.
4. **Sitemaps** bo‘limiga `sitemap.xml` yuboring. **URL inspection** yordamida bosh sahifa va bayram sahifalarini tekshirib, indexing so‘rovini yuboring.

Google HTML-file tasdiqlash varianti ham avvaldan `public/google7e71c4ef778636ab.html` ichida mavjud. Search Console boshqa fayl nomini bersa, o‘sha faylni `public/` ichiga qo‘shing.

### Yandex Webmaster

1. [Yandex Webmaster](https://webmaster.yandex.com/) xizmatida sayt qo‘shib, `https://tabriklar.vercel.app/` manzilini kiriting.
2. **HTML tag** tasdiqlash turini tanlang va meta teg ichidagi `content` qiymatini Vercel **Production Environment Variables** bo‘limida `YANDEX_SITE_VERIFICATION` nomi bilan saqlang.
3. Production deploymentni yangilang va Yandex’da tasdiqlang.
4. **Indexing → Sitemap files** bo‘limida `https://tabriklar.vercel.app/sitemap.xml` yuboring. Indeks holatini Webmaster panelidan kuzating.

### Vercel Analytics

Next.js layout’iga `@vercel/analytics` qo‘shilgan. Vercel’da **Project → Analytics** bo‘limini ochib **Web Analytics**’ni yoqing. Vercel Hobby rejasi Analytics uchun bepul quota taklif qiladi; loyihangizdagi limit va shartlarni panelda ko‘ring. Sozlangach, tashriflar va sahifalar statistikasi shu bo‘limda ko‘rinadi.
