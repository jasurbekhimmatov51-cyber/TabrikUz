"use client";

import {
  CakeSlice,
  Gamepad2,
  Mic,
  RotateCcw,
  Sparkles,
  Wind,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import type { Locale } from "@/lib/catalog";
import styles from "./party-experiences.module.css";

type Mode = "cake" | "game";

const content = {
  uz: {
    close: "Yopish",
    cakeTitle: "Shamlarni o‘chiring",
    cakeIntro: "Tilak tilang, keyin shamlarni puflab o‘chiring.",
    mic: "Mikrofonni yoqish",
    requesting: "Mikrofonga ruxsat bering…",
    listening: "Mikrofon yoqildi. Shamlarni puflang!",
    micUnavailable: "Mikrofon ochilmadi. Shamlarni tugma orqali o‘chirishingiz mumkin.",
    micExpired: "Mikrofon o‘chirildi. Qayta urinishingiz mumkin.",
    privacy: "Ovoz qurilmangizda tahlil qilinadi. U yozib olinmaydi va yuborilmaydi.",
    blow: "Shamlarni o‘chirish",
    litImage: "Beshta yonib turgan shamli bayram torti",
    outImage: "Shamlari o‘chirilgan bayram torti",
    wish: "Tilagingiz amalga oshsin!",
    relight: "Shamlarni qayta yoqish",
    gameTitle: "Yulduzlar galaktikasi",
    gameIntro: "15 soniyada porloq yulduzni 15 marta tuting. Har safar u boshqa joyda paydo bo‘ladi. Strelkalar va Enter bilan ham o‘ynash mumkin.",
    play: "O‘yinni boshlash",
    again: "Yana o‘ynash",
    points: "Ochko",
    time: "Vaqt",
    balloon: "Yulduz",
    empty: "Bo‘sh katak",
    gameEnd: "Vaqt tugadi!",
    win: "Barcha sharlarni tutdingiz!",
    score: "Natija",
  },
  ru: {
    close: "Закрыть",
    cakeTitle: "Задуйте свечи",
    cakeIntro: "Загадайте желание и задуйте свечи на торте.",
    mic: "Включить микрофон",
    requesting: "Разрешите доступ к микрофону…",
    listening: "Микрофон включён. Задуйте свечи!",
    micUnavailable: "Микрофон недоступен. Можно погасить свечи кнопкой.",
    micExpired: "Микрофон выключен. Можно попробовать снова.",
    privacy: "Звук анализируется на устройстве. Он не записывается и не передаётся.",
    blow: "Погасить свечи",
    litImage: "Праздничный торт с пятью горящими свечами",
    outImage: "Праздничный торт с погашенными свечами",
    wish: "Пусть желание сбудется!",
    relight: "Снова зажечь свечи",
    gameTitle: "Звёздная галактика",
    gameIntro: "Поймайте сияющую звезду 15 раз за 15 секунд. Каждый раз она появляется в новом месте. Можно играть стрелками и клавишей Enter.",
    play: "Начать игру",
    again: "Играть снова",
    points: "Очки",
    time: "Время",
    balloon: "Звезда",
    empty: "Пустая клетка",
    gameEnd: "Время вышло!",
    win: "Вы поймали все шарики!",
    score: "Результат",
  },
  en: {
    close: "Close",
    cakeTitle: "Blow out the candles",
    cakeIntro: "Make a wish, then blow out the candles on the cake.",
    mic: "Enable microphone",
    requesting: "Allow microphone access…",
    listening: "Microphone on. Blow out the candles!",
    micUnavailable: "Microphone access is unavailable. You can use the button to put the candles out.",
    micExpired: "The microphone has switched off. You can try again.",
    privacy: "Sound is analysed on your device. It is never recorded or sent.",
    blow: "Put out the candles",
    litImage: "A celebration cake with five lit candles",
    outImage: "A celebration cake with its candles out",
    wish: "May your wish come true!",
    relight: "Relight the candles",
    gameTitle: "Starfield chase",
    gameIntro: "Catch the glowing star 15 times in 15 seconds. It moves to a new place after each catch. Use the arrow keys and Enter to play on a keyboard.",
    play: "Start game",
    again: "Play again",
    points: "Score",
    time: "Time",
    balloon: "Star",
    empty: "Empty tile",
    gameEnd: "Time is up!",
    win: "You caught all the balloons!",
    score: "Result",
  },
} as const;

type Copy = (typeof content)[Locale];
type MicState = "idle" | "requesting" | "listening" | "micUnavailable" | "micExpired";

const candles = ["-78px", "-40px", "0px", "40px", "78px"];

function Cake({ copy }: { copy: Copy }) {
  const [lit, setLit] = useState(true);
  const [mic, setMic] = useState<MicState>("idle");
  const session = useRef(0);
  const stopListening = useRef<(() => void) | undefined>(undefined);

  const disconnect = useCallback(() => {
    session.current += 1;
    stopListening.current?.();
    stopListening.current = undefined;
  }, []);

  useEffect(() => disconnect, [disconnect]);

  function blow() {
    disconnect();
    setMic("idle");
    setLit(false);
  }

  async function listen() {
    disconnect();
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") {
      setMic("micUnavailable");
      return;
    }

    const current = session.current;
    let context: AudioContext | undefined;
    let stream: MediaStream | undefined;
    let animation = 0;
    let expiry = 0;
    stopListening.current = () => {
      cancelAnimationFrame(animation);
      window.clearTimeout(expiry);
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") void context.close().catch(() => undefined);
    };

    try {
      setMic("requesting");
      context = new AudioContext();
      void context.resume().catch(() => undefined);
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });

      if (current !== session.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.35;
      const input = context.createMediaStreamSource(stream);
      input.connect(analyser);

      const waveform = new Float32Array(analyser.fftSize);
      const spectrum = new Uint8Array(analyser.frequencyBinCount);
      const sampleWidth = context.sampleRate / analyser.fftSize;
      const airStart = Math.ceil(1450 / sampleWidth);
      const airEnd = Math.min(Math.floor(6500 / sampleWidth), spectrum.length);
      const listenStart = performance.now();
      let roomLevel = 0.012;
      let lastFrame = listenStart;
      let breath = 0;
      setMic("listening");

      const expire = () => {
        if (current !== session.current) return;
        disconnect();
        setMic("micExpired");
      };
      expiry = window.setTimeout(expire, 20000);
      stream.getAudioTracks().forEach((track) => track.addEventListener("ended", expire, { once: true }));

      function check(now: number) {
        if (current !== session.current) return;
        analyser.getFloatTimeDomainData(waveform);
        analyser.getByteFrequencyData(spectrum);
        let energy = 0;
        for (const sample of waveform) energy += sample * sample;
        const level = Math.sqrt(energy / waveform.length);
        let activeAirBins = 0;
        for (let bin = airStart; bin < airEnd; bin++) {
          if (spectrum[bin] > 105) activeAirBins += 1;
        }

        const elapsed = now - listenStart;
        const airRatio = activeAirBins / Math.max(1, airEnd - airStart);
        const threshold = Math.max(0.035, roomLevel * 2.7 + 0.011);
        if (elapsed > 250 && level > threshold && airRatio > 0.16) {
          breath += Math.min(now - lastFrame, 45);
        } else {
          breath = Math.max(0, breath - 30);
          roomLevel = roomLevel * 0.97 + Math.min(level, 0.035) * 0.03;
        }
        lastFrame = now;

        if (breath >= 120) {
          blow();
          return;
        }
        animation = requestAnimationFrame(check);
      }
      animation = requestAnimationFrame(check);
    } catch {
      if (current === session.current) {
        disconnect();
        setMic("micUnavailable");
      }
    }
  }

  return (
    <>
      <div className={styles.cakeStage} role="img" aria-label={lit ? copy.litImage : copy.outImage}>
        <div className={styles.halo} />
        <span className={styles.sparkOne}>✦</span>
        <span className={styles.sparkTwo}>✧</span>
        <span className={styles.sparkThree}>✦</span>
        <span className={styles.sparkFour}>✧</span>
        <div className={styles.treat}>
          <div className={styles.plate} />
          <div className={styles.sponge}>
            <div className={styles.icingTrim} />
            <div className={styles.icingDrips}>
              {Array.from({ length: 8 }, (_, index) => <span key={index} />)}
            </div>
            <div className={styles.icingDots}>
              {Array.from({ length: 13 }, (_, index) => <span key={index} />)}
            </div>
          </div>
          <div className={styles.frosting} />
          <div className={styles.candles}>
            {candles.map((offset, index) => (
              <div
                key={offset}
                className={styles.candle}
                style={{
                  "--offset": offset,
                  "--rise": `${index > 2 ? 4 - index : index}px`,
                  "--tilt": `${(index - 2) * 1.6}deg`,
                  "--delay": `${index * 80}ms`,
                } as CSSProperties}
              >
                <span className={styles.wick} />
                {lit && <span className={styles.flame} />}
              </div>
            ))}
          </div>
        </div>
        {!lit && (
          <div className={styles.confetti}>
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} style={{
                "--angle": `${index * 137.5}deg`,
                "--distance": `${72 + (index * 37) % 75}px`,
                "--spin": `${120 + index * 34}deg`,
                "--hue": `${(index * 53) % 360}`,
              } as CSSProperties} />
            ))}
          </div>
        )}
      </div>
      {lit ? (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={listen}
              disabled={mic === "requesting" || mic === "listening"}
            >
              <Mic size={17} aria-hidden="true" />
              {mic === "requesting" ? copy.requesting : mic === "listening" ? copy.listening : copy.mic}
            </button>
            <button type="button" className={styles.secondary} onClick={blow}>
              <Wind size={18} aria-hidden="true" />{copy.blow}
            </button>
          </div>
          <p role="status" className={mic === "micUnavailable" || mic === "micExpired" ? styles.note : styles.srOnly}>
            {mic !== "idle" && copy[mic]}
          </p>
          <p className={styles.note}>{copy.privacy}</p>
        </>
      ) : (
        <>
          <div className={styles.result} role="status"><Sparkles size={18} aria-hidden="true" />{copy.wish}</div>
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => setLit(true)}>
              <RotateCcw size={16} aria-hidden="true" />{copy.relight}
            </button>
          </div>
        </>
      )}
    </>
  );
}

const targetOrder = [4, 0, 8, 2, 6, 1, 7, 3, 5, 0, 6, 8, 1, 5, 2] as const;
const roundMilliseconds = 15000;

function Balloons({ copy }: { copy: Copy }) {
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(roundMilliseconds / 1000);
  const [phase, setPhase] = useState<"ready" | "playing" | "done">("ready");
  const [focused, setFocused] = useState<number>(targetOrder[0]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const scored = useRef(0);
  const endsAt = useRef(0);
  const startButton = useRef<HTMLButtonElement>(null);
  const playing = phase === "playing";
  const target = targetOrder[score];

  useEffect(() => {
    if (!playing) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt.current - performance.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) setPhase("done");
    };
    const interval = window.setInterval(tick, 100);
    buttons.current[targetOrder[0]]?.focus({ preventScroll: true });
    return () => window.clearInterval(interval);
  }, [playing]);

  useEffect(() => {
    if (phase === "done") startButton.current?.focus({ preventScroll: true });
  }, [phase]);

  function start() {
    scored.current = 0;
    setScore(0);
    setFocused(targetOrder[0]);
    setSeconds(roundMilliseconds / 1000);
    endsAt.current = performance.now() + roundMilliseconds;
    setPhase("playing");
  }

  function collect(position: number) {
    if (!playing || targetOrder[scored.current] !== position || performance.now() >= endsAt.current) return;
    scored.current += 1;
    setScore(scored.current);
    if (scored.current === targetOrder.length) setPhase("done");
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, tile: number) {
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const row = (Math.floor(tile / 3) + move[0] + 3) % 3;
    const column = (tile % 3 + move[1] + 3) % 3;
    buttons.current[row * 3 + column]?.focus();
  }

  const done = phase === "done";
  return (
    <>
      <div className={styles.scoreboard}>
        <span>{copy.points}<strong>{score}<small> / {targetOrder.length}</small></strong></span>
        <progress max={roundMilliseconds / 1000} value={seconds} aria-label={copy.time} />
        <span>{copy.time}<strong>{seconds}<small> s</small></strong></span>
      </div>
      <div className={styles.gameBoard}>
        {Array.from({ length: 9 }, (_, index) => (
          <button
            type="button"
            key={index}
            ref={(button) => { buttons.current[index] = button; }}
            disabled={!playing}
            tabIndex={index === focused ? 0 : -1}
            aria-label={`${index + 1}. ${playing && index === target ? copy.balloon : copy.empty}`}
            className={styles.tile}
            onFocus={() => setFocused(index)}
            onKeyDown={(event) => moveFocus(event, index)}
            onClick={() => collect(index)}
          >
            {(playing && index === target) || (phase === "ready" && index === targetOrder[0]) ? (
              <div
                className={styles.balloon}
                style={{ "--balloon-hue": `${284 + score * 19}deg` } as CSSProperties}
                aria-hidden="true"
              ><span /></div>
            ) : <span className={styles.tileStar} aria-hidden="true">✧</span>}
          </button>
        ))}
      </div>
      {done && (
        <p className={styles.result} role="status">
          <Sparkles size={18} aria-hidden="true" />
          {score === targetOrder.length ? copy.win : copy.gameEnd} {copy.score} {score}/{targetOrder.length}
        </p>
      )}
      {!playing && (
        <div className={styles.actions}>
          <button ref={startButton} type="button" className={styles.primary} onClick={start}>
            {done ? <RotateCcw size={16} aria-hidden="true" /> : <Gamepad2 size={18} aria-hidden="true" />}
            {done ? copy.again : copy.play}
          </button>
        </div>
      )}
    </>
  );
}

function ActivityBody({ locale, mode, titleId }: { locale: Locale; mode: Mode; titleId: string }) {
  const copy = content[locale];
  const cake = mode === "cake";
  const Icon = cake ? CakeSlice : Gamepad2;

  return (
    <div className={styles.activity}>
      <div className={styles.badge}><Icon size={24} aria-hidden="true" /></div>
      <h2 id={titleId}>{cake ? copy.cakeTitle : copy.gameTitle}</h2>
      <p className={styles.intro}>{cake ? copy.cakeIntro : copy.gameIntro}</p>
      {cake ? <Cake copy={copy} /> : <Balloons copy={copy} />}
    </div>
  );
}

export function PartyActivity({ locale, mode }: { locale: Locale; mode: Mode }) {
  const titleId = useId();
  return (
    <section className={styles.inline} aria-labelledby={titleId}>
      <ActivityBody locale={locale} mode={mode} titleId={titleId} />
    </section>
  );
}

export function PartyExperience({ locale, mode, onClose }: { locale: Locale; mode: Mode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousFocus = document.activeElement;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      className={styles.dialog}
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.surface}>
        <button type="button" className={styles.close} onClick={onClose} aria-label={content[locale].close}>
          <X size={21} aria-hidden="true" />
        </button>
        <ActivityBody locale={locale} mode={mode} titleId={titleId} />
      </div>
    </dialog>
  );
}
