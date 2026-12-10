import type { SupportedLocale } from "@/lib/request-validation";

type Tone = "warm" | "formal" | "playful";
export type GreetingInput = { occasion: string; tone: Tone; locale: SupportedLocale; recipient: string };

const messages = {
  birthday: {
    uz: "Tug‘ilgan kuning muborak! Bu yil seni chiroyli uchrashuvlar, yangi orzular va esda qolarli quvonchlar kutib tursin.",
    ru: "С днём рождения! Пусть новый год жизни принесёт тёплые встречи, смелые мечты и много радостных моментов.",
    en: "Happy birthday! Here’s to warm reunions, brave new dreams, and a year filled with moments you’ll want to keep.",
  },
  wedding: {
    uz: "Nikohingiz muborak! Birga qurgan hayotingiz mehrga, samimiy suhbatlarga va kichik, baxtli an’analarga boy bo‘lsin.",
    ru: "С днём свадьбы! Пусть ваша совместная жизнь наполнится нежностью, душевными разговорами и маленькими счастливыми традициями.",
    en: "Congratulations on your wedding! May your life together be full of kindness, honest conversations, and happy little traditions.",
  },
  anniversary: {
    uz: "Yilligingiz muborak! Ortga qarasangiz, kulgili va iliq xotiralar, oldinda esa birga amalga oshiradigan go‘zal rejalar ko‘p bo‘lsin.",
    ru: "С годовщиной! Пусть за плечами будет много дорогих сердцу воспоминаний, а впереди — всё новые планы на двоих.",
    en: "Happy anniversary! May your favorite memories keep you smiling, and may the best adventures still be ahead.",
  },
  love: {
    uz: "Sen oddiy kunlarimga ham alohida ma’no berasan. Hayotimda borliging va qalbimga shuncha iliqlik olib kirganing uchun rahmat.",
    ru: "С тобой даже обычные дни становятся особенными. Спасибо, что в моей жизни есть ты и столько тепла.",
    en: "You make even ordinary days feel special. Thank you for being in my life and bringing so much warmth along with you.",
  },
  holiday: {
    uz: "Bayram muborak! Buguningiz yaqinlaringiz davrasida, samimiy kulgi va esda qolarli lahzalar bilan o‘tsin.",
    ru: "С праздником! Пусть день пройдёт в кругу близких, с искренним смехом и тёплыми моментами.",
    en: "Happy holidays! I hope your day is filled with good company, genuine laughter, and moments worth remembering.",
  },
  newyear: {
    uz: "Yangi yil muborak! Yil boshi yangi umid, yil davomi esa quvonchli yangiliklar va go‘zal uchrashuvlar olib kelsin.",
    ru: "С Новым годом! Пусть он начнётся с надежды и принесёт добрые новости, светлые встречи и удачные начинания.",
    en: "Happy New Year! May it start with hope and bring good news, bright reunions, and wonderful new beginnings.",
  },
  navruz: {
    uz: "Navro‘z muborak! Bahor xonadoningizga fayz, dasturxoningizga baraka, ko‘nglingizga yangi umid olib kelsin.",
    ru: "С Наврузом! Пусть весна принесёт в ваш дом радость, на стол — изобилие, а в сердце — новую надежду.",
    en: "Happy Navruz! May spring bring warmth to your home, abundance to your table, and fresh hope to your heart.",
  },
  achievement: {
    uz: "Yutug‘ing muborak! Shuncha mehnating natijasini ko‘rish katta quvonch. Bu muvaffaqiyat oldingda yangi eshiklar ochsin.",
    ru: "Поздравляю с достижением! Как здорово видеть результат твоих усилий. Пусть этот успех откроет новые двери.",
    en: "Congratulations on your achievement! It’s wonderful to see your hard work pay off. May this success open new doors.",
  },
  gratitude: {
    uz: "Ko‘rsatgan mehring va yordaming uchun chin dildan rahmat. Qilgan yaxshiliging men uchun katta ahamiyatga ega.",
    ru: "Спасибо за заботу и помощь. Твоя доброта многое для меня значит.",
    en: "Thank you for your kindness and support. The good you’ve done means a great deal to me.",
  },
  friendship: {
    uz: "Do‘stligimiz uchun rahmat! Birga kulgan lahzalarimiz, uzun suhbatlar va samimiy xotiralar hayotimning qadrli qismi.",
    ru: "Спасибо за нашу дружбу! Наши разговоры, шутки и общие воспоминания — важная часть моей жизни.",
    en: "Thank you for being my friend! Every shared joke, long talk, and favorite memory is something I treasure.",
  },
  general: {
    uz: "Bugungi go‘zal kun muborak! Hayotingizda samimiy insonlar, ko‘nglingizda xotirjamlik va har kuni quvonishga bir sabab bo‘lsin.",
    ru: "Поздравляю с этим прекрасным днём! Пусть рядом будут искренние люди, а каждый день дарит повод для радости.",
    en: "Warm wishes for this special day! May you be surrounded by kind people and find a little something to celebrate every day.",
  },
} satisfies Record<string, Record<SupportedLocale, string>>;

const aliases: Record<string, keyof typeof messages> = {
  birthday: "birthday", tugilgan_kun: "birthday", wedding: "wedding", anniversary: "anniversary",
  love: "love", romantic: "love", holiday: "holiday", holidays: "holiday", celebration: "holiday",
  newyear: "newyear", new_year: "newyear", "new-year": "newyear", navruz: "navruz", nowruz: "navruz",
  success: "achievement", achievement: "achievement", graduation: "achievement", thanks: "gratitude",
  gratitude: "gratitude", friendship: "friendship", friends: "friendship",
};

const toneAdditions: Record<Exclude<Tone, "warm">, Record<SupportedLocale, string>> = {
  formal: {
    uz: "Sizga samimiy tilaklarimni va chuqur hurmatimni bildiraman.",
    ru: "Примите мои самые искренние пожелания.",
    en: "Please accept my sincerest wishes.",
  },
  playful: {
    uz: "Bayramona kayfiyat va kulgu kun bo‘yi tark etmasin!",
    ru: "И пусть весёлого настроения хватит с запасом!",
    en: "Here’s hoping the good mood lasts long after the celebration!",
  },
};

export function isTone(value: unknown): value is Tone {
  return value === "warm" || value === "formal" || value === "playful";
}

export function occasionName(occasion: string) {
  return Object.hasOwn(aliases, occasion) ? aliases[occasion] : "general";
}

export function personalize(text: string, input: GreetingInput) {
  const recipient = input.recipient.replace(/[\r\n\t]+/g, " ").trim();
  return recipient ? `${recipient}! ${text}` : text;
}

export function templateGreeting(input: GreetingInput) {
  const main = messages[occasionName(input.occasion)][input.locale];
  const ending = input.tone === "warm" ? "" : ` ${toneAdditions[input.tone][input.locale]}`;
  return personalize(`${main}${ending}`, input);
}
