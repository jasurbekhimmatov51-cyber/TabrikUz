"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { count, useTune, spoken, SpokenWish } from "./festive"
import { story } from "./year-card"
import Image from "next/image"
import { Check, Copy, Download, Film, ImageIcon, LockKeyhole, Mic, QrCode, Save, Send, Share2, Sparkles, Square, X } from "lucide-react"
import {
  canExportGreetingVideo,
  downloadGreeting,
  exportGreetingImage,
  exportGreetingVideo,
  type CardArtwork,
} from "@/lib/export-card"
import { languagePath } from "@/lib/catalog"
import { templateGreeting } from "@/lib/greeting-generation"
import { openTelegramShare } from "@/components/telegram-bridge"
import styles from "./studio.module.css"

export type Locale = "uz" | "ru" | "en"

export type GreetingTemplate = {
  id: string
  category: string
  image: string
  title: Record<Locale, string>
  subtitle: Record<Locale, string>
  premium?: boolean
  palette?: string
  frame?: string
}

const wishBank = [
  ["Samimiy", "Yaxshi kunlarimni yanada yorqin qilganing uchun rahmat. Sen ham har tong o‘zingni shunday aziz his qilib uyg‘on!"],
  ["Hazil", "Omading telefoningga o‘xshasin — hech qachon qo‘lingdan tushmasin! Quvvati esa doim 100% bo‘lsin!"],
  ["Qisqa", "Qalbing tinch, yo‘ling yorug‘, kulging doimiy bo‘lsin!"],
  ["Rasmiy", "Sizni chin dildan tabriklayman. Sizga mustahkam sog‘lik, oilaviy farovonlik va ishlaringizda ulkan yutuqlar tilayman."],
  ["Do‘stona", "Hali birga ko‘radigan shaharlarimiz, eslab kuladigan voqealarimiz ko‘p bo‘lsin!"],
  ["Ilhom", "Bugun orzu deb yozganlaringni bir kun kundaligingga xotira deb yozgin."],
]
export type SharedGreeting = {
  reveal?: string
  sound?: boolean
  wish?: number
  templateId: string
  recipient: string
  sender: string
  message: string
  activity?: Activity | null
  photoUrl?: string
  musicUrl?: string
  voiceUrl?: string
}

type Props = {
  template: GreetingTemplate
  locale: Locale
  onClose: () => void
  canUsePremium: boolean
  onUpgrade: () => void
  initial?: SharedGreeting
  readonly?: boolean
  signedIn?: boolean
  savedCardId?: string
  onSignIn?: () => void
  children?: ReactNode
}

type Tone = "warm" | "formal" | "playful"
type Source = "openai" | "gemini" | "template"
type Busy = "generate" | "image" | "video" | "save" | "cloud"
type Activity = "cake" | "game"
type MediaField = "photo" | "music" | "voice"
type Attachments = Partial<Record<MediaField, File>>
type CloudLink = { id: string; inviteToken?: string }
const mediaFields = ["photo", "music", "voice"] as const
const audioAccept = ".mp3,.m4a,.ogg,.webm,.wav,.aac,audio/mpeg,audio/mp4,audio/ogg,audio/webm,audio/wav,audio/aac"
const photoAccept = "image/jpeg,image/png,image/webp"
const mediaTypes: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", webm: "audio/webm",
  wav: "audio/wav", aac: "audio/aac",
}
type AnalyticsEvent = "card_generated" | "image_download" | "video_download" | "card_shared" | "card_saved"

const maxName = 70
const maxMessage = 440
const sharePrefix = "#tabrik="

const words = {
  uz: {
    studio: "Tabrik yaratish",
    shared: "Sizga tabrik keldi!",
    preview: "Jonli ko‘rinish",
    close: "Yopish",
    recipient: "Kim uchun?",
    recipientPlaceholder: "Masalan, Madina",
    sender: "Kimdan?",
    senderPlaceholder: "Ismingiz",
    tone: "Uslub",
    warm: "Samimiy",
    formal: "Rasmiy",
    playful: "Quvnoq",
    message: "Tabrik matni",
    generate: "Tabrik yozish",
    generating: "Yozilmoqda…",
    ai: "AI bilan yozish",
    templateSource: "Namuna matni",
    aiSource: "AI yozgan matn",
    image: "Rasm",
    video: "3D video",
    download: "Yuklab olish",
    share: "Havola yaratish va ulashish",
    copy: "Havolani nusxalash",
    saved: "Tabrik saqlandi.",
    save: "Saqlash",
    saving: "Saqlanmoqda…",
    copied: "Havola nusxalandi.",
    done: "Fayl tayyor. Yuklab olish boshlandi.",
    exportError: "Faylni tayyorlab bo‘lmadi. Yana urinib ko‘ring.",
    noVideo: "Bu brauzerda videoni yozib bo‘lmaydi.",
    copyError: "Havolani nusxalab bo‘lmadi.",
    saveError: "Tabrikni saqlab bo‘lmadi.",
    shareError: "Ulashish oynasini ochib bo‘lmadi. Havolani nusxalang.",
    aiError: "AI javob bermadi. Namuna matni tayyorlandi.",
    upgrade: "Premiumni faollashtirish",
    shareText: "✨ Sizga TabrikUz'dan maxsus tabrik keldi! 🎉\nTabrikUz — Quvonchni ulashing!",
    localLink: "Havola shu sayt ishlayotgan manzilda ochiladi.",
    nativeShare: "Ulashish oynasi",
  },
  ru: {
    studio: "Создать поздравление",
    shared: "Вам прислали поздравление!",
    preview: "Предпросмотр",
    close: "Закрыть",
    recipient: "Кому?",
    recipientPlaceholder: "Например, Мадине",
    sender: "От кого?",
    senderPlaceholder: "Ваше имя",
    tone: "Стиль",
    warm: "Душевный",
    formal: "Официальный",
    playful: "Весёлый",
    message: "Текст поздравления",
    generate: "Написать поздравление",
    generating: "Пишем…",
    ai: "Написать с ИИ",
    templateSource: "Текст по шаблону",
    aiSource: "Текст от ИИ",
    image: "Картинка",
    video: "3D-видео",
    download: "Скачать",
    share: "Поделиться",
    copy: "Копировать ссылку",
    saved: "Поздравление сохранено.",
    save: "Сохранить",
    saving: "Сохраняем…",
    copied: "Ссылка скопирована.",
    done: "Файл готов. Загрузка началась.",
    exportError: "Не удалось подготовить файл. Попробуйте ещё раз.",
    noVideo: "В этом браузере запись видео недоступна.",
    copyError: "Не удалось скопировать ссылку.",
    saveError: "Не удалось сохранить поздравление.",
    shareError: "Не удалось открыть меню. Скопируйте ссылку.",
    aiError: "ИИ не ответил. Подставлен текст по шаблону.",
    upgrade: "Подключить Premium",
    shareText: "✨ Вам отправили особенное поздравление в TabrikUz! 🎉\nTabrikUz — делитесь радостью!",
    localLink: "Ссылка открывается по текущему адресу сайта.",
    nativeShare: "Меню отправки",
  },
  en: {
    studio: "Create a greeting",
    shared: "You received a greeting!",
    preview: "Live preview",
    close: "Close",
    recipient: "To",
    recipientPlaceholder: "For example, Madina",
    sender: "From",
    senderPlaceholder: "Your name",
    tone: "Tone",
    warm: "Warm",
    formal: "Formal",
    playful: "Playful",
    message: "Greeting message",
    generate: "Write greeting",
    generating: "Writing…",
    ai: "Write with AI",
    templateSource: "Template message",
    aiSource: "AI-written message",
    image: "Image",
    video: "3D video",
    download: "Download",
    share: "Share",
    copy: "Copy link",
    saved: "Greeting saved.",
    save: "Save",
    saving: "Saving…",
    copied: "Link copied.",
    done: "Your file is ready and downloading.",
    exportError: "The file could not be created. Please try again.",
    noVideo: "This browser cannot record video.",
    copyError: "The link could not be copied.",
    saveError: "The greeting could not be saved.",
    shareError: "Sharing could not open. Copy the link to share it.",
    aiError: "AI did not respond. A template message is ready.",
    upgrade: "Unlock Premium",
    shareText: "✨ You received a special greeting from TabrikUz! 🎉\nTabrikUz — share the joy!",
    localLink: "The link opens at this site's current address.",
    nativeShare: "Share menu",
  },
} as const

const mediaWords = {
  uz: {
    media: "Rasm, musiqa va ovoz", photo: "Shaxsiy rasm", music: "Musiqa", voice: "Ovozli xabar",
    record: "Ovoz yozish", stop: "Yozishni tugatish", remove: "Olib tashlash",
    limit: "Rasm va ovoz 2 MB gacha, musiqa 3 MB gacha. Jami 4 MB.",
    types: "JPEG, PNG yoki WebP rasmini yoxud MP3, M4A, OGG, WebM, WAV audio faylini tanlang.",
    microphone: "Mikrofondan foydalanib bo‘lmadi. Ruxsatni tekshiring yoki audio fayl tanlang.",
    unsupportedRecording: "Mikrofonda yozish uchun HTTPS va mos brauzer kerak.",
    activity: "Interaktiv sovg‘a", none: "Tanlanmagan", cake: "Shamlarni o‘chiring", game: "Sharlarni tuting",
    qr: "QR kod", qrError: "QR kodni yaratib bo‘lmadi. Qisqaroq matn yoki saqlangan havoladan foydalaning.",
    cloud: "Media, rejalashtirish va hamkorlik", cloudHelp: "Media fayllari ulashiladigan havolaga qo‘shilishi uchun kartani bulutga saqlang.",
    required: "Media, rejalashtirish va hamkorlik uchun hisobga kiring.",
    requiresCloud: "Media bilan ulashish uchun bulutdagi havolani yarating.",
    signIn: "Kirish", unavailable: "Kirishni bosh sahifadan oching.", opens: "Ochilish vaqti", collaborate: "Boshqalar ham tilak qo‘sha olsin",
    create: "Bulutdagi havolani yaratish", created: "Havola tayyor.", creating: "Havola yaratilmoqda…",
    invalidDate: "Kelgusi 366 kun ichidan ochilish vaqtini tanlang.", cloudError: "Havola yaratilmadi. Bulut xizmati va fayllarni tekshiring.",
    invite: "Taklif havolasini nusxalash", inviteCopied: "Taklif havolasi nusxalandi.",
  },
  ru: {
    media: "Фото, музыка и голос", photo: "Ваше фото", music: "Музыка", voice: "Голосовое сообщение",
    record: "Записать голос", stop: "Остановить запись", remove: "Удалить",
    limit: "Фото и голос до 2 МБ, музыка до 3 МБ. Вместе до 4 МБ.",
    types: "Выберите фото JPEG, PNG или WebP либо запись MP3, M4A, OGG, WebM или WAV.",
    microphone: "Микрофон недоступен. Проверьте разрешение или выберите аудиофайл.",
    unsupportedRecording: "Для записи нужен HTTPS и браузер с доступом к микрофону.",
    activity: "Интерактивный подарок", none: "Без игры", cake: "Задуйте свечи", game: "Поймайте шарики",
    qr: "QR-код", qrError: "Не удалось создать QR-код. Используйте более короткий текст или сохранённую ссылку.",
    cloud: "Файлы, время открытия и соавторы", cloudHelp: "Сохраните открытку в облаке, чтобы открыть вложения по ссылке.",
    required: "Войдите в аккаунт для отправки файлов, настройки времени и приглашения соавторов.",
    requiresCloud: "Создайте облачную ссылку, чтобы поделиться открыткой с файлами.",
    signIn: "Войти", unavailable: "Войти можно с главной страницы.", opens: "Время открытия", collaborate: "Разрешить другим добавить поздравление",
    create: "Создать облачную ссылку", created: "Ссылка готова.", creating: "Создаём ссылку…",
    invalidDate: "Выберите время открытия в ближайшие 366 дней.", cloudError: "Не удалось создать ссылку. Проверьте доступ к облачному сервису и файлы.",
    invite: "Копировать приглашение", inviteCopied: "Ссылка-приглашение скопирована.",
  },
  en: {
    media: "Photo, music and voice", photo: "Personal photo", music: "Music", voice: "Voice message",
    record: "Record voice", stop: "Stop recording", remove: "Remove",
    limit: "Photo and voice up to 2 MB each, music up to 3 MB. Total 4 MB.",
    types: "Choose a JPEG, PNG or WebP photo or an MP3, M4A, OGG, WebM or WAV recording.",
    microphone: "The microphone is unavailable. Check your permission or choose an audio file.",
    unsupportedRecording: "Voice recording needs HTTPS and a browser with microphone access.",
    activity: "Interactive surprise", none: "None", cake: "Blow out the candles", game: "Catch the balloons",
    qr: "QR code", qrError: "Could not create a QR code. Use a shorter message or a saved link.",
    cloud: "Attachments, scheduling and collaborators", cloudHelp: "Save the greeting to the cloud to include its files in the share link.",
    required: "Sign in to share attachments, set an opening time or invite contributors.",
    requiresCloud: "Create a cloud link to share the greeting with its attachments.",
    signIn: "Sign in", unavailable: "You can sign in from the home page.", opens: "Opening time", collaborate: "Let others add a message",
    create: "Create cloud link", created: "Link is ready.", creating: "Creating link…",
    invalidDate: "Choose an opening time within the next 366 days.", cloudError: "Could not create a link. Check your cloud connection and attached files.",
    invite: "Copy invitation link", inviteCopied: "Invitation link copied.",
  },
} as const

const specificOccasions: Record<string, string> = { nowruz: "nowruz", winter: "newyear" }

function localGreeting(template: GreetingTemplate, locale: Locale, tone: Tone) {
  return templateGreeting({
    occasion: specificOccasions[template.id] ?? template.category,
    recipient: "",
    tone,
    locale,
  })
}

function decodeGreeting(encoded: string): unknown {
  if (!encoded.startsWith("~")) return JSON.parse(decodeURIComponent(encoded))
  const binary = atob(encoded.slice(1).replace(/-/g, "+").replace(/_/g, "/"))
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0))))
}

export function readSharedGreeting(hash?: string): SharedGreeting | null {
  const value = hash ?? (typeof window !== "undefined" ? window.location.hash : "")
  if (!value.startsWith(sharePrefix) || value.length > 9000) return null
  try {
    const parsed = decodeGreeting(value.slice(sharePrefix.length))
    if (typeof parsed !== "object" || parsed === null) return null
    const values = parsed as Record<string, unknown>
    const templateId = values.templateId ?? values.t
    const recipient = values.recipient ?? values.r
    const sender = values.sender ?? values.s
    const message = values.message ?? values.m
    const activity = values.activity ?? values.a
    if (
      typeof templateId !== "string" || !/^[a-z0-9_-]{1,80}$/i.test(templateId) ||
      typeof recipient !== "string" || recipient.length > maxName ||
      typeof sender !== "string" || sender.length > maxName ||
      typeof message !== "string" || !message.trim() || message.length > maxMessage
    ) return null
    return { templateId, recipient, sender, message, activity: activity === "cake" || activity === "game" ? activity : undefined }
  } catch {
    return null
  }
}

function makeShareLink(greeting: SharedGreeting, locale: Locale) {
  const sharePayload = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([
    greeting.templateId,greeting.recipient,greeting.sender,greeting.message,locale,greeting.reveal,greeting.sound?1:0,greeting.wish,greeting.activity
  ])))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  return new URL(`/share/${sharePayload}`, window.location.origin).toString()
}

function track(event: AnalyticsEvent, locale: Locale, category: string) {
  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, locale, category }),
    keepalive: true,
  }).catch(() => {})
}

async function copyText(value: string, container: HTMLDialogElement | null) {
  if (typeof navigator.clipboard?.writeText === "function") {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch {
      // Embedded browsers may deny permission to use the async clipboard.
    }
  }
  const field = document.createElement("textarea")
  field.value = value
  field.readOnly = true
  field.style.position = "fixed"
  field.style.left = "-9999px"
  const focused = document.activeElement
  const parent = container ?? document.body
  parent.appendChild(field)
  field.select()
  const copied = document.execCommand("copy")
  field.remove()
  if (focused instanceof HTMLElement) focused.focus()
  if (!copied) throw new Error("Clipboard copy failed.")
}

export default function Studio({ template, locale, onClose, canUsePremium, onUpgrade, initial, readonly = false, signedIn = false, savedCardId, onSignIn, children }: Props) {
  const text = words[locale]
  const extra = mediaWords[locale]
  const title = template.title[locale]
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [recipient, setRecipient] = useState(initial?.recipient ?? "")
  const [sender, setSender] = useState(initial?.sender ?? "")
  const [message, setMessage] = useState(initial?.message ?? localGreeting(template, locale, "warm"))
  const [tone, setTone] = useState<Tone>("warm")
  const [source, setSource] = useState<Source | null>(initial ? null : "template")
  const [provider, setProvider] = useState<Source>("template")
  const cardId = useRef(savedCardId)
  const [status, setStatus] = useState("")
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState<Busy | null>(null)
  const [progress, setProgress] = useState(0)
  const [shareOpen, setShareOpen] = useState(false)
  const [attachments, setAttachments] = useState<Attachments>({})
  const [seconds,setSeconds]=useState(20)
  const [ratio,setRatio]=useState("4:5")
  const [effect,setEffect]=useState("snow")
  const [modern,setModern]=useState(false)
  const [muted,setMuted]=useState(false)
  const [movie,setMovie]=useState<{file:File;url:string}|null>(null)
  const stopMovie=useRef<AbortController|null>(null)
  const lang=(uz:string,ru:string,en:string)=>locale==="uz"?uz:locale==="ru"?ru:en
  useEffect(()=>()=>{if(movie)URL.revokeObjectURL(movie.url)},[movie])
  useEffect(()=>{
    setMovie(null)
    return ()=>stopMovie.current?.abort()
  },[seconds,ratio,effect,modern,muted,recipient,sender,message,attachments])
  const [supportsVideo, setSupportsVideo] = useState(false)
  const [supportsVoice, setSupportsVoice] = useState(false)
  const [activity, setActivity] = useState<Activity | "">(initial?.activity ?? "")
  const [files, setFiles] = useState<Partial<Record<MediaField, string>>>({})
  const [opensAt, setOpensAt] = useState("")
  const [collaborative, setCollaborative] = useState(false)
  const [cloud, setCloud] = useState<CloudLink | null>(null)
  const [qr, setQr] = useState("")
  const [recording, setRecording] = useState(false)
  const mic = useRef<{ stream: MediaStream; recorder: MediaRecorder; timer: number } | null>(null)
  const mounted = useRef(false)
  const micOpening = useRef(false)
  const currentAttachments = useRef<Attachments>({})
  const [reveal,setReveal]=useState("none")
  const [sound,setSound]=useState(true)
  const [wish,setWish]=useState(0)
  const tune=useTune()
  const lastCounted=useRef("")
  const [cloudAvailable,availabilitySet]=useState<boolean|null>(null)
  const [micNotice,notice]=useState(false)
  function chooseWish(index:number){
    setMessage(wishBank[index][1])
    setSource(null)
  }
  function randomWish(){
    const current=wishBank.findIndex(([,m])=>m===message)
    const n=Math.floor(Math.random()*(wishBank.length-(current>=0?1:0)))
    chooseWish(current>=0&&n>=current?n+1:n)
  }
  function created(){
    const key=JSON.stringify([message,recipient,sender,template.id,reveal,sound,wish])
    if(!readonly&&lastCounted.current!==key){lastCounted.current=key;count("created")}
  }
  function micFallback(){
    notice(true)
    setSound(true)
    if(!tune.playing)void tune.toggle()
    announce(extra.microphone,true)
  }
  async function sendVoice(){
    const file=attachments.voice
    if(!file)return
    try{
      if(navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],text:separateVoice&&hasMessage&&!locked&&shareReady?shareLink():message})
        if(separateVoice&&hasMessage&&!locked&&shareReady)created()
        announce("Ovoz ulashildi!")
      }else{
        downloadGreeting(file,file.name)
        announce("Ovoz yuklandi. Uni tabrik bilan birga yuboring.")
      }
    }catch{announce("Ovoz yuborilmadi. Audio pleerdan yuklab ko‘ring.",true)}
  }
  async function saveStory(){
    setBusy("image")
    try{await story(artwork);created();announce("Stories rasmi yuklandi!")}
    catch{announce(text.exportError,true)}
    finally{setBusy(null)}
  }
  const locked = Boolean(template.premium) && !canUsePremium
  const artwork: CardArtwork = {
    image: files.photo ?? initial?.photoUrl ?? template.image,
    title, recipient, sender, message, accent: template.palette, frame: template.frame, locale,
    music: files.music ?? initial?.musicUrl,
    voice: files.voice ?? initial?.voiceUrl,
  }
  const separateVoice=Boolean(cloudAvailable===false && attachments.voice && !attachments.photo && !attachments.music)
  const needsCloud = Boolean(!readonly && ((Object.keys(attachments).length && !separateVoice) || opensAt || collaborative))
  const shareReady = Boolean(!needsCloud || cloud)
  const hasMessage = Boolean(message.trim())

  useEffect(() => {
    const current = dialog.current
    if (!current) return
    current.showModal()
    mounted.current = true
    const bodyOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    setSupportsVideo(canExportGreetingVideo())
    setSupportsVoice(typeof navigator.mediaDevices?.getUserMedia === "function" && typeof MediaRecorder !== "undefined")
    return () => {
      mounted.current = false
      if (mic.current) {
        window.clearTimeout(mic.current.timer)
        if (mic.current.recorder.state === "recording") mic.current.recorder.stop()
        mic.current.stream.getTracks().forEach((track) => track.stop())
        mic.current = null
      }
      current.close()
      document.body.style.overflow = bodyOverflow
    }
  }, [])

  useEffect(() => {
    if (readonly) return
    const control = new AbortController()
    void fetch("/api/status", { signal: control.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((availability) => {
        if(availability)availabilitySet(Boolean(availability.analytics))
        if (availability?.ai === "openai" || availability?.ai === "gemini") setProvider(availability.ai)
      })
      .catch(() => {})
    return () => control.abort()
  }, [readonly])

  useEffect(() => {
    const urls: Partial<Record<MediaField, string>> = {}
    for (const field of mediaFields) {
      const file = attachments[field]
      if (file) urls[field] = URL.createObjectURL(file)
    }
    setFiles(urls)
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url))
  }, [attachments])

  useEffect(() => {
    setCloud(null)
    setQr("")
    setStatus("")
  }, [recipient, sender, message, activity, opensAt, collaborative, attachments, reveal, sound, wish])

  function announce(nextStatus: string, failed = false) {
    setStatus(nextStatus)
    setError(failed)
  }

  function close() {
    if (!busy) onClose()
  }

  async function generate() {
    if (locked) {
      onUpgrade()
      return
    }
    setBusy("generate")
    announce("")
    let generated = localGreeting(template, locale, tone)
    try {
      if (provider === "template") {
        setSource("template")
      } else {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ occasion: specificOccasions[template.id] ?? template.category, locale, tone }),
          signal: AbortSignal.timeout(20_000),
        })
        if (!response.ok) throw new Error("AI request failed.")
        const result = await response.json()
        if (typeof result.text !== "string" || !result.text.trim()) throw new Error("Empty greeting.")
        generated = result.text.trim().slice(0, maxMessage)
        const generatedBy = result.source === "openai" || result.source === "gemini" ? result.source : "template"
        setSource(generatedBy)
        if (generatedBy === "template") announce(text.aiError, true)
      }
    } catch {
      setSource("template")
      announce(text.aiError, true)
    }
    setMessage(generated)
    track("card_generated", locale, template.category)
    if (signedIn) {
      try {
        await persistCard(generated)
        if (provider === "template") announce(text.saved)
      } catch {
        announce(text.saveError, true)
      }
    }
    setBusy(null)
  }

  async function exportFile(format: "image" | "video") {
    if (locked) {
      onUpgrade()
      return
    }
    setBusy(format)
    setProgress(0)
    announce("")
    try {
      const filename = `tabrikuz-${template.id}`
      if (format === "image") {
        const blob = await exportGreetingImage(artwork)
        downloadGreeting(blob, `${filename}.png`)
        track("image_download", locale, template.category)
      } else {
        const ctrl=new AbortController()
        stopMovie.current=ctrl
        const {blob,extension}=await exportGreetingVideo(muted?{...artwork,music:undefined,voice:undefined}:artwork,setProgress,{seconds,ratio,effect,modern},ctrl.signal)
        if(!mounted.current||ctrl.signal.aborted)return
        const file=new File([blob],filename+"."+extension,{type:blob.type})
        setMovie({file,url:URL.createObjectURL(file)})
      }
      created()
      announce(format==="video"?lang("Video tayyor!","Видео готово!","Video ready!"):text.done)
    } catch {
      if(format==="video"&&stopMovie.current?.signal.aborted)announce("")
      else announce(text.exportError, true)
    } finally {
      setBusy(null)
    }
  }

  const [packed,setPacked]=useState({raw:"",url:""})
  const raw=readonly||!shareReady||cloud||!hasMessage?"":plainLink()
  useEffect(()=>{
    if(!raw||typeof CompressionStream==="undefined")return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const data=raw.split("/").pop()!.replace(/-/g,"+").replace(/_/g,"/")
        const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))
        const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"))
        const result=new Uint8Array(await new Response(stream).arrayBuffer())
        const code=btoa(String.fromCharCode(...result)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")
        const url=location.origin+"/share/z."+code
        if(active&&url.length<raw.length)setPacked({raw,url})
      }catch{}
    },150)
    return ()=>{active=false;clearTimeout(timer)}
  },[raw])
  function shareLink(){return raw&&raw===packed.raw?packed.url:plainLink()}
  function plainLink() {
    if (cloud) return new URL(`/g/${cloud.id}?reveal=${reveal}&sound=${sound?1:0}&wish=${wish}`, window.location.origin).href
    if (readonly && /^\/g\/[a-z0-9_-]+$/i.test(window.location.pathname)) {
      return new URL(window.location.pathname, window.location.origin).href
    }
    return makeShareLink({
      templateId: template.id,
      recipient: recipient.trim(),
      sender: sender.trim(),
      message: message.trim(),
      reveal, sound, wish, activity: activity || undefined,
    }, locale)
  }

  function attach(field: MediaField, file?: File) {
    announce("")
    if (!file) {
      const next = { ...currentAttachments.current }
      delete next[field]
      currentAttachments.current = next
      setAttachments(next)
      return
    }
    const suppliedType = file.type.toLowerCase().split(";")[0]
    const fileExtension = file.name.split(".").pop()?.toLowerCase() ?? ""
    const type = (!suppliedType || suppliedType === "application/octet-stream" || suppliedType === "audio/x-wav")
      ? (Object.hasOwn(mediaTypes, fileExtension) ? mediaTypes[fileExtension] : suppliedType)
      : suppliedType
    const validType = field === "photo" ? photoAccept.split(",").includes(type) : audioAccept.split(",").includes(type)
    if (!validType || file.size < 12) {
      announce(extra.types, true)
      return
    }
    const normalizedFile = suppliedType === type ? file : new File([file], file.name, { type, lastModified: file.lastModified })
    const next = { ...currentAttachments.current, [field]: normalizedFile }
    const total = Object.values(next).reduce((bytes, entry) => bytes + entry.size, 0)
    if (total > 4_000_000 || file.size > (field === "music" ? 3_000_000 : 2_000_000)) {
      announce(extra.limit, true)
      return
    }
    currentAttachments.current = next
    setAttachments(next)
  }

  function stopRecording() {
    const active = mic.current
    if (active?.recorder.state === "recording") active.recorder.stop()
  }

  async function recordVoice() {
    if (!supportsVoice) {
      micFallback()
      return
    }
    if (mic.current) {
      stopRecording()
      return
    }
    if (micOpening.current) return
    if(tune.playing)void tune.toggle()
    notice(false)
    micOpening.current = true
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"]
        .find((format) => MediaRecorder.isTypeSupported(format))
      if (!mime) throw new Error("Unsupported recording format.")
      const recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 96_000 })
      const chunks: Blob[] = []
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      recorder.onstop = () => {
        if (mic.current) window.clearTimeout(mic.current.timer)
        mic.current?.stream.getTracks().forEach((track) => track.stop())
        mic.current = null
        if (!mounted.current) return
        setRecording(false)
        if (!chunks.length) {
          micFallback()
          return
        }
        const type = mime.split(";")[0]
        const extension = type === "audio/mp4" ? "m4a" : type === "audio/ogg" ? "ogg" : "webm"
        attach("voice", new File(chunks, `voice.${extension}`, { type }))
      }
      recorder.onerror = () => {
        if (mic.current) window.clearTimeout(mic.current.timer)
        stream?.getTracks().forEach((track) => track.stop())
        mic.current = null
        if (mounted.current) {
          setRecording(false)
          micFallback()
        }
      }
      recorder.start()
      mic.current = { recorder, stream, timer: window.setTimeout(stopRecording, 15_000) }
      setRecording(true)
      announce("")
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      micFallback()
    } finally {
      micOpening.current = false
    }
  }

  async function createCloudLink() {
    const requested = opensAt ? new Date(opensAt).getTime() : null
    if (requested !== null && (!Number.isFinite(requested) || requested <= Date.now() || requested > Date.now() + 366 * 86_400_000)) {
      announce(extra.invalidDate, true)
      return
    }
    setBusy("cloud")
    announce("")
    try {
      const content = {
        templateId: template.id, recipient, sender, message, locale, collaborative,
        activity: activity || null,
        opensAt: requested === null ? null : new Date(requested).toISOString(),
      }
      const form = new FormData()
      form.set("data", JSON.stringify(content))
      for (const field of mediaFields) {
        const file = attachments[field]
        if (file) form.set(field, file)
      }
      const multipart = Boolean(Object.keys(attachments).length)
      const response = await fetch("/api/cards", {
        method: "POST",
        headers: multipart ? undefined : { "Content-Type": "application/json" },
        body: multipart ? form : JSON.stringify(content),
        signal: AbortSignal.timeout(25_000),
      })
      if (!response.ok) throw new Error("Cloud link was not created.")
      const result = await response.json()
      if (typeof result.id !== "string" || !/^[a-z0-9_-]{22}$/i.test(result.id)) throw new Error("Invalid cloud link.")
      setCloud({ id: result.id, inviteToken: typeof result.inviteToken === "string" ? result.inviteToken : undefined })
      setQr("")
      created()
      announce(extra.created)
    } catch {
      announce(extra.cloudError, true)
    } finally {
      setBusy(null)
    }
  }

  async function copyInvitation() {
    if (!cloud?.inviteToken) return
    const link = new URL(`/g/${cloud.id}/invite`, window.location.origin)
    link.searchParams.set("lang", locale)
    link.hash = cloud.inviteToken
    try {
      await copyText(link.href, dialog.current)
      announce(extra.inviteCopied)
    } catch {
      announce(text.copyError, true)
    }
  }

  async function generateQr() {
    if (qr) {
      setQr("")
      return
    }
    try {
      created()
      const { default: QRCode } = await import("qrcode")
      setQr(await QRCode.toDataURL(shareLink(), { width: 640, errorCorrectionLevel: "L" }))
      announce("QR-kod tayyor!")
    } catch {
      announce(extra.qrError, true)
    }
  }

  async function copyLink() {
    announce("")
    try {
      created()
      await copyText(shareLink(), dialog.current)
      announce(text.copied)
      track("card_shared", locale, template.category)
    } catch {
      announce(text.copyError, true)
    }
  }

  async function nativeShare() {
    if (!navigator.share) {
      await copyLink()
      return
    }
    try {
      created()
      await navigator.share({ title, text: text.shareText, url: shareLink() })
      announce("Havola ulashildi!")
      track("card_shared", locale, template.category)
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === "AbortError")) announce(text.shareError, true)
    }
  }

  function shareTelegram() {
    created()
    try{openTelegramShare(shareLink(), text.shareText);announce("Telegram uchun havola tayyor!")}catch{announce(text.shareError,true);return}
    track("card_shared", locale, template.category)
  }

  async function persistCard(content: string) {
    const response = await fetch("/api/account/cards", {
      method: cardId.current ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cardId.current, templateId: template.id, occasion: template.category, recipient, sender, message: content, locale }),
      signal: AbortSignal.timeout(12_000),
    })
    if (!response.ok) throw new Error("Card was not saved.")
    const data = await response.json()
    if (typeof data.card?.id !== "string") throw new Error("Saved card ID was missing.")
    cardId.current = data.card.id
    track("card_saved", locale, template.category)
  }

  async function save() {
    setBusy("save")
    announce("")
    try {
      await persistCard(message)
      announce(text.saved)
    } catch {
      announce(text.saveError, true)
    } finally {
      setBusy(null)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={styles.dialog}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className={styles.shell}>
        <div className={styles.header}>
          <div className={styles.heading}>
            <span className={styles.headingIcon}><Sparkles size={20} aria-hidden="true" /></span>
            <h2 id={titleId}>{readonly ? text.shared : text.studio}</h2>
          </div>
          <button type="button" className={styles.secondary} disabled={recording} aria-pressed={tune.playing} onClick={()=>void tune.toggle()}>{tune.error?"Audio mavjud emas":tune.playing?"♫ O‘chirish":"♫ "+extra.music}</button>
          <button type="button" className={styles.close} onClick={close} disabled={busy !== null} aria-label={text.close} autoFocus>
            <X size={21} aria-hidden="true" />
          </button>
        </div>

        <div className={`${styles.workspace} ${readonly ? styles.readonly : ""}`}>
          {!readonly && (
            <div className={styles.fields}>
              <div className={styles.names}>
                <label>{text.recipient}
                  <input disabled={busy !== null} value={recipient} maxLength={maxName} placeholder={text.recipientPlaceholder} onChange={(event) => setRecipient(event.target.value)} />
                </label>
                <label>{text.sender}
                  <input disabled={busy !== null} value={sender} maxLength={maxName} placeholder={text.senderPlaceholder} onChange={(event) => setSender(event.target.value)} />
                </label>
              </div>
              <fieldset disabled={busy !== null}>
                <legend>{text.tone}</legend>
                <div className={styles.tones}>
                  {(["warm", "formal", "playful"] as const).map((option) => (
                    <button type="button" key={option} aria-pressed={tone === option} onClick={() => setTone(option)}>{text[option]}</button>
                  ))}
                </div>
              </fieldset>
              <label className={styles.letterPaper}><span><Sparkles size={17} aria-hidden="true" />{text.message}</span>
                <textarea
                  value={message}
                  disabled={busy !== null}
                  maxLength={maxMessage}
                  rows={5}
                  onChange={(event) => { setMessage(event.target.value); setSource(null) }}
                />
              </label>
              <div className={styles.meta}>
                <span>{source ? (source === "template" ? text.templateSource : text.aiSource) : ""}</span>
                <span>{message.length}/{maxMessage}</span>
              </div>
              <button type="button" className={styles.primary} disabled={busy!==null} onClick={randomWish}><Sparkles size={16}/> Tasodifiy zo‘r tilak</button>
              <details className={styles.details}>
                <summary>Yangi tilaklar · 6 ta</summary>
                {wishBank.map(([style,line],i)=><button key={style} className={styles.pick} disabled={busy!==null} onClick={()=>chooseWish(i)} type="button"><b>{style}</b>{line}</button>)}
              </details>
              <label>Sirli ochilish
                <select value={reveal} disabled={busy!==null} onChange={e=>setReveal(e.target.value)}>
                  <option value="none">Darhol ko‘rsatish</option><option value="gift">🎁 Sovg‘a qutisi</option><option value="letter">✉ Konvert</option>
                </select>
              </label>
              <label>Bayramona musiqa
                <select value={sound?"1":"0"} onChange={e=>setSound(e.target.value==="1")}>
                  <option value="1">{reveal==="none"?"Musiqa tugmasi bilan":"Sovg‘a ochilganda yoqish"}</option>
                  <option value="0">O‘chiq boshlash</option>
                </select>
              </label>
              <label>Tayyor audio-tilak · qurilma ovozi
                <select value={wish} onChange={e=>setWish(Number(e.target.value))}>
                  <option value={0}>Tanlanmagan</option>
                  {spoken.slice(1).map((line,i)=><option key={line} value={i+1}>{line}</option>)}
                </select>
              </label>
              <SpokenWish index={wish}/>
              <label>{extra.activity}
                <select value={activity} disabled={busy !== null} onChange={(event) => {
                  const next = event.target.value
                  setActivity(next === "cake" || next === "game" ? next : "")
                }}>
                  <option value="">{extra.none}</option>
                  <option value="cake">{extra.cake}</option>
                  <option value="game">{extra.game}</option>
                </select>
              </label>
              <details className={styles.details}>
                <summary>{extra.media} · 🎙 Ovoz yozish</summary>
                {(!supportsVoice||micNotice)&&<p className={styles.notice} role="status">Mikrofon ochilmadi. ♫ Musiqa yoki tayyor audio-tilak bilan davom eting.</p>}
                {cloudAvailable===false&&<p className={styles.notice}>Hozir fayllar havolaga qo‘shilmaydi. Ovozni alohida fayl sifatida yoki 3D video bilan yuboring. Oddiy havola uchun surat va musiqa fayllarini olib tashlang.</p>}
                {attachments.voice&&<button className={styles.primary} type="button" onClick={()=>void sendVoice()}>Ovozni yuborish / yuklash</button>}
                <div className={styles.media}>
                  <p className={styles.help}>{extra.limit}</p>
                  {mediaFields.map((field) => (
                    <div key={field}>
                      <label>{extra[field]}
                        <input
                          type="file"
                          disabled={busy !== null || (field === "voice" && recording)}
                          accept={field === "photo" ? photoAccept : audioAccept}
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            if (file) attach(field, file)
                            event.currentTarget.value = ""
                          }}
                        />
                      </label>
                      {attachments[field] && (
                        <div className={styles.mediaRow}>
                          <span className={styles.help}>{attachments[field]?.name}</span>
                          <button className={styles.mediaMutedButton} type="button" disabled={busy !== null} onClick={() => attach(field)}>{extra.remove}</button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className={styles.mediaRow}>
                    <button type="button" className={styles.secondary} disabled={busy !== null} onClick={() => void recordVoice()}>
                      {recording ? <Square size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
                      {recording ? extra.stop : extra.record}
                    </button>
                  </div>
                </div>
              </details>
              <div className={styles.formActions}>
                <button type="button" className={styles.primary} onClick={() => void generate()} disabled={busy !== null}>
                  {locked ? <LockKeyhole size={17} /> : <Sparkles size={18} />}
                  {locked ? text.upgrade : busy === "generate" ? text.generating : provider === "template" ? text.generate : text.ai}
                </button>
                {signedIn && !locked && (
                  <button type="button" className={styles.secondary} disabled={busy !== null || !hasMessage} onClick={() => void save()}>
                    <Save size={16} aria-hidden="true" /> {busy === "save" ? text.saving : text.save}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={styles.artworkColumn}>
            {!readonly && <p className={styles.previewLabel}>{text.preview}</p>}
            <div className={styles.card} data-frame={template.frame} style={{ "--card-accent": template.palette ?? "#f4cf87" } as CSSProperties}>
              <div className={styles.cardImage}>
                <Image src={artwork.image} alt="" fill sizes="(max-width: 700px) 90vw, 520px" loading="lazy" />
              </div>
              <div className={styles.cardText}>
                <Sparkles className={styles.cardSparkle} size={29} aria-hidden="true" />
                <h3>{title}</h3>
                {recipient.trim() && <strong className={styles.cardRecipient}>{recipient.trim()}</strong>}
                <p className={message.length > 280 ? styles.compactMessage : undefined}>{message}</p>
                {sender.trim() && <span className={styles.cardSender}>{sender.trim()}</span>}
              </div>
              <span className={styles.cardBrand}>TabrikUz bilan yaratilgan</span>
            </div>

            {(artwork.music || artwork.voice) && (
              <div className={styles.media}>
                {artwork.music && <audio src={artwork.music} controls preload="metadata" aria-label={extra.music} />}
                {artwork.voice && <audio src={artwork.voice} controls preload="metadata" aria-label={extra.voice} />}
              </div>
            )}

            <section className={styles.movie}>
              <h3><Film size={20}/>{lang("Video studiya","Видеостудия","Video studio")} <small>{ratio} · {seconds} s</small></h3>
              <fieldset disabled={busy!==null}>
                <label>{lang("Davomiylik","Длительность","Duration")}<select value={seconds} onChange={e=>setSeconds(+e.target.value)}>
                  {[10,20,30].map(n=><option key={n} value={n}>{n} s · {n===10?"1×":n===20?"0.5×":"0.33×"}</option>)}
                </select></label>
                <label>Format<select value={ratio} onChange={e=>setRatio(e.target.value)}>{["4:5","9:16","1:1","16:9"].map(r=><option key={r}>{r}</option>)}</select></label>
                <label>{lang("Effekt","Эффект","Effect")}<select value={effect} onChange={e=>setEffect(e.target.value)}>
                  <option value="snow">{lang("Mayin qor","Снег","Snow")}</option><option value="gold">{lang("Oltin uchqun","Искры","Sparks")}</option><option value="stars">{lang("Yulduzlar","Звёзды","Stars")}</option><option value="none">{lang("Effektsiz","Без эффекта","None")}</option>
                </select></label>
                <label>{lang("Sarlavha","Заголовок","Heading")}<select value={modern?"modern":"classic"} onChange={e=>setModern(e.target.value==="modern")}><option value="classic">Georgia</option><option value="modern">Arial</option></select></label>
              </fieldset>
              {(artwork.music||artwork.voice)&&<label><input type="checkbox" checked={muted} disabled={!!busy} onChange={e=>setMuted(e.target.checked)}/> {lang("Ovozsiz video","Без звука","Mute audio")} · {lang("Audio video uzunligida kesiladi","Аудио по длине видео","Audio ends with video")}</label>}
              {busy==="video"?<button className={styles.secondary} type="button" onClick={()=>stopMovie.current?.abort()}>{Math.round(progress*100)}% · {lang("Bekor qilish","Отмена","Cancel")}</button>:
              <button type="button" className={styles.primary} onClick={()=>void exportFile("video")} disabled={!!busy||!hasMessage||!supportsVideo||recording}><Film size={17}/>{lang("Video yaratish","Создать видео","Create video")}</button>}
              {!supportsVideo&&<p>{text.noVideo}</p>}
              {movie&&<><video controls playsInline src={movie.url}/>
                <button type="button" className={styles.secondary} onClick={()=>{downloadGreeting(movie.file,movie.file.name);track("video_download",locale,template.category)}}><Download size={16}/>{text.download}</button>
                {navigator.canShare?.({files:[movie.file]})?<button type="button" className={styles.secondary} onClick={()=>void navigator.share({files:[movie.file]}).catch(e=>{if(e.name!=="AbortError")announce(text.shareError,true)})}>{lang("Video faylni ulashish","Поделиться видео","Share video file")}</button>:<p>{lang("Videoni yuklab olib, Telegram’da fayl sifatida yuboring.","Скачайте видео и отправьте в Telegram.","Download the video to send it on Telegram.")}</p>}</>}
              <button type="button" className={styles.telegram} disabled={!!busy||locked||!hasMessage||recording} onClick={()=>shareReady?shareTelegram():setShareOpen(true)}><Send size={16}/>{lang("Telegram · tabrik havolasi","Telegram · ссылка","Telegram · greeting link")}</button>
              {!shareReady&&<p>{extra.requiresCloud}</p>}
              {separateVoice&&<p>{lang("Havola ovozsiz. Ovozni videoda yuboring.","Ссылка без голоса.","Link excludes voice.")}</p>}
            </section>
            <div className={styles.actions} aria-label={text.download}>
              <button type="button" className={styles.secondary} onClick={() => void exportFile("image")} disabled={busy !== null || !hasMessage}>
                {locked ? <LockKeyhole size={15} /> : <ImageIcon size={16} />} {text.image}
                <span className={styles.format}>PNG</span>
              </button>

              <button type="button" className={styles.secondary} onClick={() => {if(!shareOpen&&shareReady)created();setShareOpen(!shareOpen)}} aria-expanded={shareOpen} disabled={!hasMessage || locked || busy !== null || recording}>
                <Share2 size={15} aria-hidden="true" /> {text.share}
              </button>
            </div>
            {shareOpen && hasMessage && (
              <div className={styles.sharing}>
                {separateVoice&&<p>Havolada ovoz yo‘q. “Ovozni yuborish” orqali audio fayl va havolani birga yuborib ko‘ring. Ayrim ilovalar faqat faylni oladi.</p>}
                {separateVoice&&<button className={styles.secondary} type="button" onClick={()=>void sendVoice()}>Ovozni yuborish</button>}
                {shareReady&&<input className={styles.link} aria-label="Tabrik havolasi" readOnly onFocus={e=>e.target.select()} value={shareLink()}/>}
                <button type="button" className={styles.secondary} disabled={busy!==null||locked||!hasMessage} onClick={()=>void saveStory()}>Stories · PNG 9:16</button>
                <button type="button" className={styles.secondary} disabled={!hasMessage || !shareReady || busy !== null} onClick={() => void copyLink()}><Copy size={15} aria-hidden="true" /> {text.copy}</button>
                <button type="button" className={styles.secondary} disabled={!hasMessage || !shareReady || busy !== null} onClick={shareTelegram}><Send size={15} aria-hidden="true" /> Telegram</button>
                <button type="button" className={styles.secondary} disabled={!hasMessage || !shareReady || busy !== null} onClick={() => void generateQr()} aria-expanded={Boolean(qr)}><QrCode size={15} aria-hidden="true" /> {extra.qr}</button>
                {typeof navigator.share === "function" && (
                  <button type="button" className={styles.secondary} disabled={!hasMessage || !shareReady || busy !== null} onClick={() => void nativeShare()}><Share2 size={15} aria-hidden="true" /> {text.nativeShare}</button>
                )}
                {qr && (
                  <div className={styles.qr}>
                    {/* The QR is drawn locally from this greeting's share link. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qr} alt={extra.qr} width={200} height={200} />
                    <a href={qr} download={`tabrikuz-${template.id}-qr.png`}>{text.download}</a>
                  </div>
                )}

                {!readonly && (
                  <details className={`${styles.details} ${styles.schedule}`} open={needsCloud || undefined}>
                    <summary>{extra.cloud}</summary>
                    {cloudAvailable===false?<p>Bulut xizmati ulanmagan. Fayl, vaqt va jamoaviy rejimni olib tashlab oddiy havola yarating.</p>:!signedIn ? (
                      <p>{extra.required} {onSignIn
                        ? <button type="button" className={styles.secondary} onClick={onSignIn}>{extra.signIn}</button>
                        : extra.unavailable}</p>
                    ) : (
                      <div className={styles.schedule}>
                        <p>{needsCloud && !cloud ? extra.requiresCloud : extra.cloudHelp}</p>
                        <label>{extra.opens}
                          <input type="datetime-local" disabled={busy !== null} value={opensAt} onChange={(event) => setOpensAt(event.target.value)} />
                        </label>
                        <label className={styles.check}>
                          <input type="checkbox" disabled={busy !== null} checked={collaborative} onChange={(event) => setCollaborative(event.target.checked)} />
                          {extra.collaborate}
                        </label>
                        <button type="button" className={styles.primary} disabled={!hasMessage || busy !== null || recording || Boolean(cloud)} onClick={() => void createCloudLink()}>
                          {busy === "cloud" ? extra.creating : cloud ? extra.created : extra.create}
                        </button>
                        {cloud?.inviteToken && <button type="button" className={styles.secondary} onClick={() => void copyInvitation()}><Copy size={15} aria-hidden="true" />{extra.invite}</button>}
                      </div>
                    )}
                  </details>
                )}
              </div>
            )}
            {busy === "video" && <progress className={styles.progress} value={progress} max={1} aria-label={text.video} />}
            <div className={styles.status} aria-live="polite">
              {status && <p data-error={error || undefined}>{error ? null : <Check size={15} aria-hidden="true" />}{status}</p>}
              {busy === "image" && <p><Download size={15} aria-hidden="true" />{text.download}…</p>}
            </div>
          </div>
        </div>
        {children}
      </div>
    </dialog>
  )
}
