export const locales = ["uz", "ru", "en"] as const;
export type Locale = (typeof locales)[number];
export type Words = Record<Locale, string>;

export function languagePath(locale: Locale) {
  return locale === "uz" ? "/" : `/${locale}`;
}

export const categories = [
  { id: "all", label: { uz: "Barchasi", en: "All designs", ru: "Все дизайны" } },
  { id: "birthday", label: { uz: "Tug‘ilgan kun", en: "Birthday", ru: "День рождения" } },
  { id: "wedding", label: { uz: "To‘y", en: "Wedding", ru: "Свадьба" } },
  { id: "holiday", label: { uz: "Bayram", en: "Holidays", ru: "Праздники" } },
  { id: "gratitude", label: { uz: "Minnatdorchilik", en: "Gratitude", ru: "Благодарность" } },
] as const;

export type Category = Exclude<(typeof categories)[number]["id"], "all">;
export type Template = {
  id: string;
  category: Category;
  image: string;
  title: Words;
  subtitle: Words;
  premium?: boolean;
  palette?: string;
  frame?: string;
};

const signatureTemplates: Template[] = [
  {
    id: "cake", category: "birthday", image: "/art/birthday.webp",
    title: { uz: "Shirin tilaklar", en: "Sweet wishes", ru: "Сладкие пожелания" },
    subtitle: { uz: "Tug‘ilgan kun", en: "Birthday", ru: "День рождения" },
  },
  {
    id: "rings", category: "wedding", image: "/art/wedding.webp", premium: true,
    title: { uz: "Bir umr baxt", en: "A lifetime of happiness", ru: "Счастья на всю жизнь" },
    subtitle: { uz: "Nikoh va to‘y", en: "Wedding", ru: "Свадьба" },
  },
  {
    id: "nowruz", category: "holiday", image: "/art/nowruz.webp",
    title: { uz: "Navro‘z muborak", en: "Happy Nowruz", ru: "С Наврузом" },
    subtitle: { uz: "Bahor bayrami", en: "Spring celebration", ru: "Праздник весны" },
  },
  {
    id: "eid", category: "holiday", image: "/art/eid.webp",
    title: { uz: "Hayit muborak", en: "Eid Mubarak", ru: "Ид мубарак" },
    subtitle: { uz: "Hayit bayrami", en: "Eid", ru: "Праздник Ид" },
  },
  {
    id: "flowers", category: "gratitude", image: "/art/thanks.webp",
    title: { uz: "Chin dildan rahmat", en: "A heartfelt thank you", ru: "Спасибо от всего сердца" },
    subtitle: { uz: "Minnatdorchilik", en: "Gratitude", ru: "Благодарность" },
  },
  {
    id: "winter", category: "holiday", image: "/art/winter.webp", premium: true,
    title: { uz: "Yangi yil sehri", en: "New Year magic", ru: "Новогоднее волшебство" },
    subtitle: { uz: "Yangi yil", en: "New Year", ru: "Новый год" },
  },
];

export const ui = {
  uz: {
    brand: "TabrikUz", home: "Bosh sahifa", designs: "Shablonlar", how: "Qanday ishlaydi?", premium: "Premium",
    signIn: "Kirish", create: "Tabrik yaratish", openMenu: "Menyuni ochish", closeMenu: "Menyuni yopish",
    heroLabel: "TABRIKUZ · 2027 KOLLEKSIYASI", heroLine1: "Quvonchni", heroLine2: "ulashing!",
    heroDescription: "Har bir bayramga o‘zgacha tabrik. Chiroyli dizayn tanlang, tilak yozing va yaqinlaringizga jo‘nating.",
    viewDesigns: "Shablonlarni ko‘rish", downloadMedia: "Rasm va video", shareTelegram: "Telegram orqali ulashish",
    collectionLabel: "DIZAYNLAR TO‘PLAMI", collection: "Har lahzaga mos shablon",
    collectionDescription: "Sevimli dizayningizni tanlang va uni o‘z tilaklaringiz bilan bezating.",
    searchLabel: "Tabrik dizaynlarini qidirish", searchPlaceholder: "Masalan, tug‘ilgan kun yoki gullar", results: "ta dizayn", noResults: "Bu so‘z bo‘yicha dizayn topilmadi.",
    free: "Bepul", useDesign: "Tanlash", all: "Barcha shablonlar", fewer: "Kamroq ko‘rsatish",
    stepsTitle: "Uch qadamda tabrik yarating", choose: "Dizayn tanlang", chooseDescription: "Tug‘ilgan kun, to‘y yoki bayramga mos dizaynni oching.",
    personalize: "Tilak yozing", personalizeDescription: "Ism va tilak kiriting. Xohlasangiz, avtomatik matndan boshlang.",
    send: "Yuboring", sendDescription: "Kartani rasm yoki video sifatida yuklab oling yoki havolasini yuboring.",
    terms: "Maxfiylik", account: "Hisobim", admin: "Admin panel", signOut: "Chiqish",
    accountOff: "Google orqali kirish hali sozlanmagan.", authError: "Google orqali kirish amalga oshmadi.", saved: "Saqlangan tabriklar",
    googleSignIn: "Google orqali davom etish", googleSignInHint: "Google hisobingiz bilan kiring. Birinchi kirishda TabrikUz hisobi yaratiladi.",
    noSaved: "Saqlangan tabriklar yo‘q.", showSaved: "Ochish", savedError: "Tabriklar ro‘yxatini yuklab bo‘lmadi.",
    paymentSuccess: "To‘lov yuborildi. Tasdiqlangach, Premium hisobingizda ochiladi.",
    paymentActive: "Premium hisobingizda ochildi.", paymentCancel: "To‘lov bekor qilindi.",
    privacyIntro: "Ulashish havolasiga tabrik matni va kiritilgan ismlar qo‘shiladi. Havolani olgan har kim tabrikni ocha oladi. Hisobga saqlashni tanlasangiz, tabrik Supabase ma’lumotlar bazasida saqlanadi.",
    privacyAi: "Tashqi matn yaratish xizmati sozlangan bo‘lsa, tanlangan voqea, til va ohang, shuningdek kiritgan qabul qiluvchi ismi ushbu xizmatga yuborilishi mumkin. Tabrik matnini o‘zingiz yozishingiz ham mumkin.",
    privacyStats: "Statistika tashriflar va tabrik bilan bog‘liq amallar sonini hisoblaydi. Reklama faqat sozlangan va ruxsat berilgan bo‘lsa yuklanadi.",
  },
  ru: {
    brand: "TabrikUz", home: "Главная", designs: "Шаблоны", how: "Как это работает?", premium: "Премиум",
    signIn: "Войти", create: "Создать открытку", openMenu: "Открыть меню", closeMenu: "Закрыть меню",
    heroLabel: "TABRIKUZ · КОЛЛЕКЦИЯ 2027", heroLine1: "Делитесь", heroLine2: "радостью!",
    heroDescription: "Особенное поздравление для любого праздника. Выберите дизайн, добавьте пожелание и отправьте его близким.",
    viewDesigns: "Посмотреть шаблоны", downloadMedia: "Фото и видео", shareTelegram: "Отправка в Telegram",
    collectionLabel: "КОЛЛЕКЦИЯ ДИЗАЙНОВ", collection: "Шаблон для любого случая",
    collectionDescription: "Выберите любимый дизайн и дополните его своими пожеланиями.",
    searchLabel: "Поиск дизайна открытки", searchPlaceholder: "Например, день рождения или цветы", results: "шаблонов", noResults: "По этому запросу ничего не найдено.",
    free: "Бесплатно", useDesign: "Выбрать", all: "Все шаблоны", fewer: "Показать меньше",
    stepsTitle: "Открытка за три шага", choose: "Выберите дизайн", chooseDescription: "Откройте дизайн для дня рождения, свадьбы или другого праздника.",
    personalize: "Добавьте пожелание", personalizeDescription: "Впишите имя и пожелание. При желании начните с предложенного текста.",
    send: "Поделитесь", sendDescription: "Скачайте открытку как фото или видео либо отправьте ссылку.",
    terms: "Конфиденциальность", account: "Мой аккаунт", admin: "Панель администратора", signOut: "Выйти",
    accountOff: "Вход через Google пока не настроен.", authError: "Не удалось войти через Google.", saved: "Сохранённые открытки",
    googleSignIn: "Продолжить с Google", googleSignInHint: "Войдите с аккаунтом Google. При первом входе будет создан аккаунт TabrikUz.",
    noSaved: "У вас пока нет сохранённых открыток.", showSaved: "Открыть", savedError: "Не удалось загрузить сохранённые открытки.",
    paymentSuccess: "Оплата отправлена. Премиум станет доступен после подтверждения.",
    paymentActive: "Премиум активирован.", paymentCancel: "Оплата отменена.",
    privacyIntro: "Ссылка для отправки содержит текст поздравления и введённые имена. Открыть её сможет любой, кому вы её отправите. Если сохранить открытку в аккаунте, она будет храниться в базе Supabase.",
    privacyAi: "При подключённом генераторе выбранный повод, язык, тон и указанное имя получателя могут быть переданы внешнему сервису. Поздравление также можно написать самостоятельно.",
    privacyStats: "Статистика учитывает число посещений и действий с открытками. Реклама загружается при наличии настройки и согласия.",
  },
  en: {
    brand: "TabrikUz", home: "Home", designs: "Templates", how: "How it works", premium: "Premium",
    signIn: "Sign in", create: "Create a card", openMenu: "Open menu", closeMenu: "Close menu",
    heroLabel: "TABRIKUZ · 2027 COLLECTION", heroLine1: "Share the", heroLine2: "joy!",
    heroDescription: "A special greeting for every occasion. Choose a beautiful design, write a wish, and send it to someone you love.",
    viewDesigns: "Browse templates", downloadMedia: "Image and video", shareTelegram: "Share to Telegram",
    collectionLabel: "DESIGN COLLECTION", collection: "A template for every moment",
    collectionDescription: "Pick a design you love and make it yours with a personal message.",
    searchLabel: "Search greeting designs", searchPlaceholder: "For example, birthday or flowers", results: "designs", noResults: "No designs matched that search.",
    free: "Free", useDesign: "Choose", all: "All templates", fewer: "Show fewer",
    stepsTitle: "Make a greeting in three steps", choose: "Choose a design", chooseDescription: "Find a design for a birthday, wedding, or holiday.",
    personalize: "Make it personal", personalizeDescription: "Add a name and a message. Start from suggested text if you like.",
    send: "Share your card", sendDescription: "Download it as an image or video, or send a link.",
    terms: "Privacy", account: "My account", admin: "Admin panel", signOut: "Sign out",
    accountOff: "Google sign-in hasn’t been configured yet.", authError: "Google sign-in failed.", saved: "Saved greetings",
    googleSignIn: "Continue with Google", googleSignInHint: "Sign in with Google. Your TabrikUz account is created the first time you sign in.",
    noSaved: "You haven’t saved any greetings yet.", showSaved: "Open", savedError: "Saved greetings couldn’t be loaded.",
    paymentSuccess: "Payment submitted. Premium will activate after confirmation.",
    paymentActive: "Premium is active.", paymentCancel: "Payment was cancelled.",
    privacyIntro: "Share links include the greeting text and any names you add. Anyone with the link can open it. If you save your greeting to your account, it is stored in Supabase.",
    privacyAi: "When an external generator is configured, the selected occasion, language, tone, and any recipient name you entered may be sent to that provider. You can also write a greeting yourself.",
    privacyStats: "Statistics count visits and actions on greetings. Ads load when configured and allowed.",
  },
} as const;

const finishes = [
  { id: "portrait", hue: "#e8b0c5", name: { uz: "Nafis portret", ru: "Нежный портрет", en: "Soft portrait" } },
  { id: "arch", hue: "#e0bb78", name: { uz: "Oltin ravoq", ru: "Золотая арка", en: "Golden arch" } },
  { id: "split", hue: "#afbee9", name: { uz: "Moviy ufq", ru: "Голубой горизонт", en: "Blue horizon" } },
  { id: "border", hue: "#d8ab7e", name: { uz: "Mis hoshiya", ru: "Медная рамка", en: "Copper border" } },
  { id: "ribbon", hue: "#de97b6", name: { uz: "Ipak tasma", ru: "Шёлковая лента", en: "Silk ribbon" } },
  { id: "poster", hue: "#9dcaba", name: { uz: "Zumrad", ru: "Изумруд", en: "Emerald" } },
  { id: "offset", hue: "#bfa5e8", name: { uz: "Binafsha oqshom", ru: "Сиреневый вечер", en: "Violet evening" } },
  { id: "soft", hue: "#eed5a7", name: { uz: "Tong nuri", ru: "Утренний свет", en: "Morning light" } },
  { id: "minimal", hue: "#e9e0ec", name: { uz: "Sokin lahza", ru: "Тихий момент", en: "Quiet moment" } },
] as const;

const premiumConcepts: Template[] = [
  { id: "birthday-midnight", category: "birthday", image: "/art/birthday.webp", premium: true, palette: "#f3c978", frame: "midnight", title: { uz: "Yulduzli tun", ru: "Звёздная ночь", en: "Starlit night" }, subtitle: { uz: "Tungi bayram", ru: "Ночной праздник", en: "A night celebration" } },
  { id: "birthday-neon", category: "birthday", image: "/art/gift.webp", premium: true, palette: "#75e8dc", frame: "neon", title: { uz: "Neon quvonch", ru: "Неоновая радость", en: "Neon joy" }, subtitle: { uz: "Yorqin tilaklar", ru: "Яркие пожелания", en: "Bright wishes" } },
  { id: "birthday-editorial", category: "birthday", image: "/art/birthday.webp", premium: true, palette: "#e8bdac", frame: "editorial", title: { uz: "Bayramona portret", ru: "Праздничный портрет", en: "Celebration portrait" }, subtitle: { uz: "Nafis tabrik", ru: "Элегантное поздравление", en: "An elegant greeting" } },
  { id: "birthday-prism", category: "birthday", image: "/art/gift.webp", premium: true, palette: "#bb9cff", frame: "prism", title: { uz: "Kamalak tilak", ru: "Радужное пожелание", en: "Prism wishes" }, subtitle: { uz: "Rangli bayram", ru: "Яркий праздник", en: "A colourful celebration" } },
  { id: "birthday-retro", category: "birthday", image: "/art/birthday.webp", premium: true, palette: "#e7a36e", frame: "retro", title: { uz: "Retro kecha", ru: "Ретро-вечеринка", en: "Retro party" }, subtitle: { uz: "Esda qolarli kun", ru: "Памятный день", en: "A day to remember" } },
  { id: "birthday-garden", category: "birthday", image: "/art/thanks.webp", premium: true, palette: "#a6d6a9", frame: "garden", title: { uz: "Gullar ichra", ru: "Среди цветов", en: "In the garden" }, subtitle: { uz: "Bahoriy bayram", ru: "Весенний праздник", en: "A garden celebration" } },
  { id: "wedding-silk", category: "wedding", image: "/art/wedding.webp", premium: true, palette: "#e3c2a0", frame: "silk", title: { uz: "Oq atlas", ru: "Белый шёлк", en: "Ivory silk" }, subtitle: { uz: "Nikoh tabrigi", ru: "Свадебное поздравление", en: "Wedding wishes" } },
  { id: "wedding-garden", category: "wedding", image: "/art/nowruz.webp", premium: true, palette: "#b7d2a2", frame: "garden", title: { uz: "Bog‘dagi va’da", ru: "Обещание в саду", en: "A promise in the garden" }, subtitle: { uz: "Ikki qalb uchun", ru: "Для двух сердец", en: "For two hearts" } },
  { id: "wedding-editorial", category: "wedding", image: "/art/wedding.webp", premium: true, palette: "#f0d49b", frame: "editorial", title: { uz: "Abadiy nafislik", ru: "Вечная элегантность", en: "Timeless elegance" }, subtitle: { uz: "Bir umrga birga", ru: "Вместе на всю жизнь", en: "Together for life" } },
  { id: "wedding-night", category: "wedding", image: "/art/winter.webp", premium: true, palette: "#d1b0ff", frame: "midnight", title: { uz: "Oy shu’lasida", ru: "В сиянии луны", en: "By moonlight" }, subtitle: { uz: "Shomgi nikoh", ru: "Свадьба под звёздами", en: "A moonlit wedding" } },
  { id: "wedding-prism", category: "wedding", image: "/art/wedding.webp", premium: true, palette: "#e5b9d0", frame: "prism", title: { uz: "Ikki qalb", ru: "Два сердца", en: "Two hearts" }, subtitle: { uz: "Muhabbat hikoyasi", ru: "История любви", en: "A love story" } },
  { id: "wedding-rose", category: "wedding", image: "/art/thanks.webp", premium: true, palette: "#efa8b7", frame: "rose", title: { uz: "Atirgul va va’da", ru: "Розы и обещание", en: "Roses and a promise" }, subtitle: { uz: "To‘y ayyomi", ru: "День свадьбы", en: "Wedding day" } },
  { id: "holiday-emerald", category: "holiday", image: "/art/nowruz.webp", premium: true, palette: "#9fd2a9", frame: "garden", title: { uz: "Yashil bahor", ru: "Зелёная весна", en: "Emerald spring" }, subtitle: { uz: "Navro‘z uchun", ru: "К Наврузу", en: "A Nowruz greeting" } },
  { id: "holiday-moon", category: "holiday", image: "/art/eid.webp", premium: true, palette: "#e9ce89", frame: "midnight", title: { uz: "Hilol nuri", ru: "Свет полумесяца", en: "Crescent glow" }, subtitle: { uz: "Hayit muborak", ru: "С праздником Ид", en: "Eid Mubarak" } },
  { id: "holiday-winter", category: "holiday", image: "/art/winter.webp", premium: true, palette: "#a9d7ed", frame: "prism", title: { uz: "Qish ertagi", ru: "Зимняя сказка", en: "Winter tale" }, subtitle: { uz: "Yangi yil sehri", ru: "Новогоднее волшебство", en: "New Year magic" } },
  { id: "holiday-lantern", category: "holiday", image: "/art/eid.webp", premium: true, palette: "#f2bc78", frame: "lantern", title: { uz: "Chiroqlar bayrami", ru: "Праздник огней", en: "Festival of lights" }, subtitle: { uz: "Mehr va shukrona", ru: "Тепло и благодарность", en: "Warmth and gratitude" } },
  { id: "holiday-festive", category: "holiday", image: "/art/gift.webp", premium: true, palette: "#df9dc6", frame: "confetti", title: { uz: "Bayram shukuhi", ru: "Праздничное настроение", en: "Festive spirit" }, subtitle: { uz: "Quvonch ulashing", ru: "Делитесь радостью", en: "Share the joy" } },
  { id: "holiday-arch", category: "holiday", image: "/art/nowruz.webp", premium: true, palette: "#efd18b", frame: "arch", title: { uz: "Sharqona bayram", ru: "Восточный праздник", en: "A festive arch" }, subtitle: { uz: "Go‘zal tilaklar", ru: "Добрые пожелания", en: "Heartfelt wishes" } },
  { id: "thanks-rose", category: "gratitude", image: "/art/thanks.webp", premium: true, palette: "#e9a8bf", frame: "rose", title: { uz: "Gul bilan rahmat", ru: "Спасибо с цветами", en: "Thanks in bloom" }, subtitle: { uz: "Chin dildan", ru: "От всего сердца", en: "From the heart" } },
  { id: "thanks-silk", category: "gratitude", image: "/art/thanks.webp", premium: true, palette: "#d8bc91", frame: "silk", title: { uz: "Samimiy tashakkur", ru: "Искренняя благодарность", en: "A heartfelt thank you" }, subtitle: { uz: "Mehr uchun", ru: "За вашу доброту", en: "For your kindness" } },
  { id: "thanks-garden", category: "gratitude", image: "/art/nowruz.webp", premium: true, palette: "#a9d8b0", frame: "garden", title: { uz: "Mehr gullari", ru: "Цветы доброты", en: "Flowers of kindness" }, subtitle: { uz: "Minnatdorchilik", ru: "С благодарностью", en: "With gratitude" } },
  { id: "thanks-prism", category: "gratitude", image: "/art/gift.webp", premium: true, palette: "#b8a6ec", frame: "prism", title: { uz: "Do‘stlik ranglari", ru: "Краски дружбы", en: "Colours of friendship" }, subtitle: { uz: "Do‘stingiz uchun", ru: "Для вашего друга", en: "For your friend" } },
  { id: "thanks-editorial", category: "gratitude", image: "/art/thanks.webp", premium: false, palette: "#ead7ac", frame: "editorial", title: { uz: "Yurakdan rahmat", ru: "Спасибо от сердца", en: "Thanks from the heart" }, subtitle: { uz: "Oddiy va nafis", ru: "Просто и элегантно", en: "Simple and elegant" } },
  { id: "thanks-neon", category: "gratitude", image: "/art/gift.webp", premium: true, palette: "#72dfd2", frame: "neon", title: { uz: "Yorqin minnatdorlik", ru: "Яркая благодарность", en: "Bright gratitude" }, subtitle: { uz: "Katta rahmat", ru: "Большое спасибо", en: "A big thank you" } },
];

export const templates: Template[] = [
  ...signatureTemplates,
  ...finishes.flatMap((finish) =>
    signatureTemplates.map((design) => ({
      ...design,
      id: `${design.id}-${finish.id}`,
      title: finish.name,
      subtitle: design.title,
      palette: finish.hue,
      frame: finish.id,
      premium: design.premium || finish.id !== "minimal",
    })),
  ),
  ...premiumConcepts,
];
