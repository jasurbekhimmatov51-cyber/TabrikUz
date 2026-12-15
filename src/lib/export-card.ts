export type CardArtwork = {
  image: string
  title: string
  recipient: string
  sender: string
  message: string
  accent?: string
  frame?: string
  locale?: "uz" | "ru" | "en"
  music?: string
  voice?: string
}

const width = 1080
const height = 1350
const gold = "#f4cf87"
const ivory = "#fff6e6"

function loadCover(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const cover = new Image()
    cover.crossOrigin = "anonymous"
    cover.onload = () => resolve(cover)
    cover.onerror = () => reject(new Error("The greeting artwork could not be loaded."))
    cover.src = source
  })
}

function canvasSurface(video: boolean) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d", { alpha: false })
  if (!context) throw new Error("The browser could not create a canvas.")
  context.scale(canvas.width / width, canvas.height / height)
  return { canvas, context }
}

function wrapLines(context: CanvasRenderingContext2D, content: string, maxWidth: number) {
  return content.split(/\r?\n/).flatMap((paragraph) => {
    if (!paragraph.trim()) return [""]
    const lines: string[] = []
    let line = ""
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word
      if (context.measureText(candidate).width <= maxWidth) {
        line = candidate
        continue
      }
      if (line) lines.push(line)
      line = ""
      for (const character of word) {
        if (line && context.measureText(line + character).width > maxWidth) {
          lines.push(line)
          line = ""
        }
        line += character
      }
    }
    if (line) lines.push(line)
    return lines
  })
}

function textBlock(
  context: CanvasRenderingContext2D,
  text: string,
  centerY: number,
  options: { size: number; minSize: number; maxHeight: number; maxWidth?: number; fill: string; weight?: number },
) {
  const maxWidth = options.maxWidth ?? 830
  let size = options.size
  const setFont = () => {
    context.font = `${options.weight ?? 400} ${size}px Georgia, serif`
  }
  setFont()
  let lines = wrapLines(context, text, maxWidth)
  while (lines.length * size * 1.27 > options.maxHeight && size > options.minSize) {
    size -= 2
    setFont()
    lines = wrapLines(context, text, maxWidth)
  }
  const lineHeight = size * 1.27
  const visibleLines = lines.slice(0, Math.max(1, Math.floor(options.maxHeight / lineHeight)))
  if (visibleLines.length < lines.length) {
    visibleLines[visibleLines.length - 1] += "…"
  }
  context.save()
  context.textAlign = "center"
  context.textBaseline = "middle"
  context.fillStyle = options.fill
  visibleLines.forEach((line, index) => {
    const y = centerY + (index - (visibleLines.length - 1) / 2) * lineHeight
    context.fillText(line, width / 2, y, maxWidth)
  })
  context.restore()
}

function sparkle(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath()
  context.moveTo(x, y - radius)
  context.quadraticCurveTo(x + radius * 0.16, y - radius * 0.16, x + radius, y)
  context.quadraticCurveTo(x + radius * 0.16, y + radius * 0.16, x, y + radius)
  context.quadraticCurveTo(x - radius * 0.16, y + radius * 0.16, x - radius, y)
  context.quadraticCurveTo(x - radius * 0.16, y - radius * 0.16, x, y - radius)
  context.fill()
}

function render(
  context: CanvasRenderingContext2D,
  cover: HTMLImageElement,
  card: CardArtwork,
  progress: number,
  animated: boolean,
) {
  const phase = progress * Math.PI * 2
  const accent = card.accent && /^#[a-f0-9]{6}$/i.test(card.accent) ? card.accent : gold
  const split = card.frame === "split" || card.frame === "offset" || card.frame === "editorial"
  const arch = card.frame === "arch"
  const fullFrame = ["border", "poster", "ribbon", "midnight", "neon", "prism", "retro", "garden", "silk", "rose", "lantern", "confetti"].includes(card.frame ?? "") || !card.frame
  const artHeight = split ? 725 : 1050
  const scale = Math.max(width / cover.naturalWidth, artHeight / cover.naturalHeight) * (1 + progress * 0.065)
  const coverWidth = cover.naturalWidth * scale
  const coverHeight = cover.naturalHeight * scale
  context.fillStyle = "#170f20"
  context.fillRect(0, 0, width, height)
  context.save()
  context.beginPath()
  if (arch) {
    context.moveTo(0, artHeight)
    context.lineTo(0, 330)
    context.bezierCurveTo(0, -65, width, -65, width, 330)
    context.lineTo(width, artHeight)
    context.closePath()
  } else {
    context.rect(0, 0, width, artHeight)
  }
  context.clip()
  context.drawImage(cover, (width - coverWidth) / 2, (artHeight - coverHeight) / 2, coverWidth, coverHeight)
  context.restore()

  const shadow = context.createLinearGradient(0, 0, 0, height)
  shadow.addColorStop(0, "rgba(20, 12, 29, 0.16)")
  shadow.addColorStop(0.31, "rgba(20, 12, 29, 0.04)")
  shadow.addColorStop(split ? 0.42 : 0.49, "rgba(20, 12, 29, 0.56)")
  shadow.addColorStop(split ? 0.54 : 0.76, "rgba(20, 12, 29, 0.96)")
  shadow.addColorStop(1, "#170f20")
  context.fillStyle = shadow
  context.fillRect(0, 0, width, height)

  if (fullFrame) {
    context.strokeStyle = `${accent}88`
    context.lineWidth = 2
    context.strokeRect(36, 36, width - 72, height - 72)
    context.lineWidth = 1
    context.strokeRect(47, 47, width - 94, height - 94)
  }

  context.save()
  context.strokeStyle = `${accent}b8`
  context.fillStyle = `${accent}38`
  context.lineWidth = 3
  if (card.frame === "midnight" || card.frame === "lantern") {
    const drift = animated ? Math.sin(phase) * 15 : 0
    for (let ring = 0; ring < 3; ring += 1) {
      context.beginPath()
      context.ellipse(width / 2, 245, 90 + ring * 44 + drift, 168 + ring * 28, 0, 0, Math.PI * 2)
      context.globalAlpha = 0.22 - ring * 0.035
      context.stroke()
    }
    if (card.frame === "lantern") {
      context.globalAlpha = 0.22
      context.beginPath()
      context.moveTo(width / 2 - 42, 170)
      context.lineTo(width / 2 + 42, 170)
      context.lineTo(width / 2 + 30, 330)
      context.lineTo(width / 2 - 30, 330)
      context.closePath()
      context.fill()
      context.stroke()
    }
  } else if (card.frame === "prism" || card.frame === "retro") {
    for (let stripe = 0; stripe < 5; stripe += 1) {
      const offset = stripe * 40 + (animated ? Math.sin(phase + stripe) * 10 : 0)
      context.globalAlpha = 0.14
      context.beginPath()
      context.moveTo(65 + offset, 95)
      context.lineTo(130 + offset, 95)
      context.lineTo(460 + offset, 405)
      context.lineTo(395 + offset, 405)
      context.closePath()
      context.fill()
    }
  } else if (card.frame === "garden" || card.frame === "rose") {
    for (let leaf = 0; leaf < 8; leaf += 1) {
      const side = leaf % 2 ? 1 : -1
      const x = width / 2 + side * (85 + Math.floor(leaf / 2) * 56)
      const y = 140 + Math.floor(leaf / 2) * 74 + (animated ? Math.sin(phase + leaf) * 7 : 0)
      context.globalAlpha = 0.22
      context.beginPath()
      context.ellipse(x, y, 14, 32, side * -0.72, 0, Math.PI * 2)
      context.fill()
      context.stroke()
    }
  } else if (card.frame === "silk" || card.frame === "confetti" || card.frame === "neon") {
    for (let wave = 0; wave < 3; wave += 1) {
      const y = 135 + wave * 51
      context.globalAlpha = card.frame === "neon" ? 0.3 - wave * 0.06 : 0.19
      context.beginPath()
      context.moveTo(80, y)
      context.bezierCurveTo(300, y - 90, 760, y + 90, 1000, y - 8)
      context.stroke()
    }
  }
  context.restore()

  context.fillStyle = accent
  for (let index = 0; index < 23; index += 1) {
    const x = 76 + (index * 187) % 928
    const y = 90 + (index * 113) % 470 + (animated ? Math.sin(phase + index) * 18 : 0)
    const radius = index % 5 === 0 ? 10 : 3
    context.globalAlpha = animated ? 0.26 + 0.34 * (1 + Math.sin(phase + index)) / 2 : 0.43
    sparkle(context, x, y, radius)
  }
  context.globalAlpha = 1
  context.textAlign = "center"
  context.textBaseline = "middle"

  context.fillStyle = accent
  sparkle(context, width / 2, 545, 19)
  textBlock(context, card.title, 635, { size: 76, minSize: 49, maxHeight: 186, fill: ivory, weight: 600 })
  if (card.recipient.trim()) {
    textBlock(context, card.recipient.trim(), 770, { size: 45, minSize: 30, maxHeight: 104, fill: accent, weight: 600 })
  }
  const messageTop = card.recipient.trim() ? 830 : 780
  const messageHeight = card.sender.trim() ? 322 : 367
  textBlock(context, card.message.trim(), messageTop + messageHeight / 2, {
    size: 38,
    minSize: 22,
    maxHeight: messageHeight,
    fill: ivory,
  })
  if (card.sender.trim()) {
    textBlock(context, card.sender.trim(), 1196, { size: 34, minSize: 24, maxHeight: 68, fill: accent, weight: 600 })
  }

  context.fillStyle = ivory
  context.font = "600 27px Georgia, serif"
  context.fillText("TabrikUz", width / 2, 1270)
}

export async function exportGreetingImage(card: CardArtwork): Promise<Blob> {
  const cover = await loadCover(card.image)
  const { canvas, context } = canvasSurface(false)
  render(context, cover, card, 0, false)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error("The image could not be exported."))
    }, "image/png")
  })
}

const videoTypes = ["video/mp4;codecs=avc1.42001f", "video/webm;codecs=vp8", "video/webm", "video/mp4"]
const soundVideoTypes = [
  "video/mp4;codecs=avc1.42001f,mp4a.40.2",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
]

function supportedMedia(withSound = false) {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
  ) return null
  return (withSound ? soundVideoTypes : videoTypes).find((mime) => MediaRecorder.isTypeSupported(mime)) ?? null
}

export function canExportGreetingVideo() {
  return supportedMedia() !== null
}

type Sound = { buffer: AudioBuffer; volume: number }

async function decodeSound(context: AudioContext, url: string, volume: number): Promise<Sound> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error("The greeting audio could not be loaded.")
  return { buffer: await context.decodeAudioData(await response.arrayBuffer()), volume }
}

function prepareAudio(context: AudioContext, clips: Sound[]) {
  const target = context.createMediaStreamDestination()
  const playAudio = () => {
    for (const clip of clips) {
      const source = context.createBufferSource()
      source.buffer = clip.buffer
      const gain = context.createGain()
      gain.gain.value = clip.volume
      source.connect(gain).connect(target)
      source.start()
    }
  }
  return { target, playAudio }
}

const shareLine = {
  uz: "Quvonchni ulashing!",
  ru: "Делитесь радостью!",
  en: "Share the joy!",
} as const

function easeOut(value: number) {
  const clamped = Math.max(0, Math.min(1, value))
  return 1 - (1 - clamped) ** 3
}

function revealText(
  context: CanvasRenderingContext2D,
  text: string,
  centerY: number,
  progress: number,
  options: { size: number; minSize: number; maxHeight: number; maxWidth?: number; fill: string; weight?: number },
) {
  if (!text.trim() || progress <= 0) return
  const amount = easeOut(progress)
  context.save()
  context.globalAlpha *= amount
  context.translate(0, (1 - amount) * 46)
  textBlock(context, text, centerY, options)
  context.restore()
}

function sceneWeight(progress: number, start: number, fadeInEnd: number, fadeOutStart = 1, end = 1) {
  const inWeight = easeOut((progress - start) / Math.max(.001, fadeInEnd - start))
  const outWeight = 1 - easeOut((progress - fadeOutStart) / Math.max(.001, end - fadeOutStart))
  return Math.max(0, Math.min(inWeight, outWeight))
}

function drawPhotoCard(
  context: CanvasRenderingContext2D,
  cover: HTMLImageElement,
  x: number,
  y: number,
  cardWidth: number,
  cardHeight: number,
  accent: string,
  zoom: number,
  tilt = 0,
  progress = 0,
) {
  context.save()
  context.translate(x + cardWidth / 2, y + cardHeight / 2)
  context.rotate(tilt)
  context.beginPath()
  context.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 30)
  context.clip()
  const scale = Math.max(cardWidth / cover.naturalWidth, cardHeight / cover.naturalHeight) * zoom
  const imageWidth = cover.naturalWidth * scale
  const imageHeight = cover.naturalHeight * scale
  context.drawImage(cover, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight)
  const vignette = context.createLinearGradient(0, -cardHeight / 2, 0, cardHeight / 2)
  vignette.addColorStop(0, `${accent}12`)
  vignette.addColorStop(.65, "rgba(12,7,20,.02)")
  vignette.addColorStop(1, "rgba(12,7,20,.38)")
  context.fillStyle = vignette
  context.fillRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight)
  // A restrained animated highlight stays clipped to the artwork frame.
  const sweepX = -cardWidth + (progress % 1) * cardWidth * 2.8
  const glint = context.createLinearGradient(sweepX - 90, 0, sweepX + 90, 0)
  glint.addColorStop(0, "rgba(255,255,255,0)")
  glint.addColorStop(.5, "rgba(255,244,215,.15)")
  glint.addColorStop(1, "rgba(255,255,255,0)")
  context.fillStyle = glint
  context.fillRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight)
  context.restore()

  context.save()
  context.translate(x + cardWidth / 2, y + cardHeight / 2)
  context.rotate(tilt)
  context.shadowColor = `${accent}55`
  context.shadowBlur = 24
  context.strokeStyle = `${accent}c0`
  context.lineWidth = 2
  context.beginPath()
  context.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 30)
  context.stroke()
  context.restore()
}

const sceneIntro = {
  uz: "SIZ UCHUN MAXSUS TABRIK",
  ru: "ОСОБЕННОЕ ПОЗДРАВЛЕНИЕ ДЛЯ ВАС",
  en: "A SPECIAL GREETING FOR YOU",
} as const

// Perspective projection with back-face culling and a fixed studio light.
function drawGiftScene(ctx: CanvasRenderingContext2D, p: number, accent: string) {
  type Point = [number, number, number]
  const faces: { points: Point[]; depth: number; color: string; light: number }[] = []
  function mesh(vertices: Point[], polygons: number[][], center: Point, angle: number, tilt: number, color: string) {
    const points = vertices.map(([x,y,z]): Point => {
      const u = x*Math.cos(angle) - z*Math.sin(angle)
      const v = z*Math.cos(angle) + x*Math.sin(angle)
      return [center[0]+u, center[1]+y*Math.cos(tilt)-v*Math.sin(tilt), center[2]+v*Math.cos(tilt)+y*Math.sin(tilt)]
    })
    for (const polygon of polygons) {
      const ring = polygon.map(i => points[i])
      const [a,b,c] = ring
      const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2]
      const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2]
      const x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx
      if (x*a[0]+y*a[1]+z*(a[2]-1550) >= 0) continue
      const light = (-.5*x-.72*y+.48*z)/Math.hypot(x,y,z)
      faces.push({points:ring, depth:ring.reduce((sum,v)=>sum+v[2],0)/ring.length, color, light})
    }
  }
  const phase = p*Math.PI*2
  for(let i=0;i<12;i++) {
    const t = phase+i*Math.PI/6
    const r = 12+7*(i%3)
    mesh([[0,-r*1.6,0],[r,0,0],[0,0,r],[-r,0,0],[0,0,-r],[0,r*1.6,0]],
      [[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]],
      [(i%2?1:-1)*(474+30*Math.sin(t)), 540*Math.cos(t), 120*Math.sin(t)], phase*3+i, t, i%3?gold:accent)
  }
  ctx.save()
  if(p<.22) {
    const turn = -.72+p*8
    const tilt = .31
    const lift = easeOut(Math.min(1,Math.max(0,(p-.08)/.1)))
    function box(w:number,h:number,d:number,offset:number,color:string, dx=0, dz=0) {
      const vertices: Point[] = []
      for(const z of [-d,d]) for(const y of [-h,h]) for(const x of [-w,w]) vertices.push([x+dx,y,z+dz])
      mesh(vertices, [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]],
        [0,235+offset*Math.cos(tilt)-18*Math.sin(phase*4),offset*Math.sin(tilt)],turn,tilt,color)
    }
    function wrapped(size:number,h:number,y:number,color:string) {
      const half=(size-23)/2
      for(const i of [-1,0,1]) for(const j of [-1,0,1]) {
        box(i?half:23,h,j?half:23,y,i*j?color:gold,i*(half+23),j*(half+23))
      }
    }
    wrapped(147,105,0,"#ae4986")
    wrapped(158,26,-131-120*lift,"#e36ca1")
    if(lift>0) {
      const glow=ctx.createRadialGradient(540,760,0,540,760,260*lift)
      glow.addColorStop(0,"#fff6b6")
      glow.addColorStop(1,"#ffc96000")
      ctx.fillStyle=glow
      ctx.fillRect(280,500,520,520)
    }
  }
  for(const face of faces.sort((a,b)=>a.depth-b.depth)) {
    ctx.globalAlpha = Math.abs(face.points[0][0])<320 ? Math.min(1,Math.max(0,(.22-p)*25)) : .84
    ctx.beginPath()
    for(const [x,y,z] of face.points) {
      const scale=1550/(1550-z)
      ctx.lineTo(width/2+x*scale,height/2+y*scale)
    }
    ctx.closePath()
    ctx.fillStyle=face.color
    ctx.fill()
    ctx.fillStyle=face.light>.45 ? "rgba(255,255,255,"+((face.light-.45)*.8)+")" : "rgba(33,6,52,"+((.45-face.light)*.46)+")"
    ctx.fill()
    ctx.strokeStyle=Math.abs(face.points[0][0])<320 ? face.color : "#fff3cf80"
    ctx.lineWidth=1.4
    ctx.stroke()
  }
  ctx.restore()
}

function drawVideoFrame(
  context: CanvasRenderingContext2D,
  cover: HTMLImageElement,
  card: CardArtwork,
  progress: number,
  modern = false,
) {
  const p = Math.max(0, Math.min(progress, 1))
  const phase = p * Math.PI * 2
  const accent = card.accent && /^#[a-f0-9]{6}$/i.test(card.accent) ? card.accent : gold
  const coverScale = Math.max(width / cover.naturalWidth, height / cover.naturalHeight) * (1.08 + 0.15 * easeOut(p))
  const coverWidth = cover.naturalWidth * coverScale
  const coverHeight = cover.naturalHeight * coverScale
  const pan = Math.sin(phase * 0.55) * 36
  const intro = sceneWeight(p, 0, .04, .14, .23)
  const portrait = sceneWeight(p, .17, .25, .39, .48)
  const letter = sceneWeight(p, .42, .51, .69, .78)
  const outro = sceneWeight(p, .73, .82)

  context.fillStyle = "#140d20"
  context.fillRect(0, 0, width, height)
  context.save()
  context.beginPath()
  context.rect(0, 0, width, height)
  context.clip()
  context.drawImage(cover, (width - coverWidth) / 2 + pan, (height - coverHeight) / 2 - pan * 0.55, coverWidth, coverHeight)
  context.restore()

  const shade = context.createLinearGradient(0, 0, 0, height)
  shade.addColorStop(0, "rgba(12, 7, 20, .24)")
  shade.addColorStop(.28, "rgba(15, 9, 23, .05)")
  shade.addColorStop(.52, "rgba(15, 9, 23, .56)")
  shade.addColorStop(.78, "rgba(15, 9, 23, .94)")
  shade.addColorStop(1, "#140d20")
  context.fillStyle = shade
  context.fillRect(0, 0, width, height)

  const glow = context.createRadialGradient(width / 2 + Math.sin(phase) * 150, 320, 12, width / 2, 380, 610)
  glow.addColorStop(0, `${accent}36`)
  glow.addColorStop(1, `${accent}00`)
  context.fillStyle = glow
  context.fillRect(0, 0, width, 930)

  drawGiftScene(context, p, accent)

  const drawIntroScene = () => {
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.fillStyle = `${accent}bb`
    context.font = modern ? "700 25px Arial, sans-serif" : "700 25px Georgia, serif"
    context.fillText(sceneIntro[card.locale ?? "uz"], width / 2, 410)
    context.fillStyle = ivory
    context.font = modern ? "700 58px Arial, sans-serif" : "700 58px Georgia, serif"
    context.fillText("TabrikUz", width / 2, 478)
    context.save()
    context.globalAlpha *= .8
    context.fillStyle = accent
    context.font = modern ? "600 28px Arial, sans-serif" : "600 28px Georgia, serif"
    context.fillText(shareLine[card.locale ?? "uz"], width / 2, 532)
    context.restore()
    const orbit = 140 + Math.sin(phase * 2) * 16
    context.strokeStyle = `${accent}88`
    context.lineWidth = 2
    context.beginPath()
    context.ellipse(width / 2, 475, orbit, orbit * .52, phase * .15, 0, Math.PI * 2)
    context.stroke()
    sparkle(context, width / 2, 345, 16)
  }

  const drawPortraitScene = () => {
    const move = easeOut((p - .17) / .19)
    const cardY = 110 + (1 - move) * 90
    const cardHeight = 500
    drawPhotoCard(context, cover, 82, cardY, width - 164, cardHeight, accent, 1.08 + move * .03, (1 - move) * -.025, p)
    revealText(context, card.title, 735, easeOut((p - .2) / .19), { size: 74, minSize: 45, maxHeight: 176, fill: ivory, weight: 600 })
    if (card.recipient.trim()) {
      revealText(context, card.recipient.trim(), 850, easeOut((p - .28) / .18), { size: 50, minSize: 32, maxHeight: 110, fill: accent, weight: 600 })
    }
    context.save()
    context.globalAlpha *= .7
    context.strokeStyle = `${accent}aa`
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(190, 925)
    context.lineTo(width - 190, 925)
    context.stroke()
    context.restore()
  }

  const drawMessageScene = () => {
    context.save()
    context.fillStyle = "#130c20"
    context.fillRect(0, 0, width, height)
    const wash = context.createRadialGradient(width / 2, 365, 8, width / 2, 470, 730)
    wash.addColorStop(0, `${accent}38`)
    wash.addColorStop(1, "#130c2000")
    context.fillStyle = wash
    context.fillRect(0, 0, width, height)
    context.restore()

    const photoReveal = easeOut((p - .43) / .18)
    drawPhotoCard(context, cover, 370, 118, 340, 245, accent, 1.1, Math.sin(phase) * .006, p)
    context.save()
    context.globalAlpha *= photoReveal
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.fillStyle = accent
    context.font = modern ? "600 24px Arial, sans-serif" : "600 24px Georgia, serif"
    context.fillText(card.title, width / 2, 412)
    context.restore()

    const panelIn = easeOut((p - .48) / .2)
    const panelY = 510 + (1 - panelIn) * 48
    context.save()
    context.globalAlpha *= panelIn
    context.fillStyle = "#21162df2"
    context.strokeStyle = `${accent}88`
    context.shadowColor = `${accent}34`
    context.shadowBlur = 38
    context.lineWidth = 1.5
    context.beginPath()
    context.roundRect(70, panelY, width - 140, 510, 34)
    context.fill()
    context.shadowBlur = 0
    context.stroke()
    context.save()
    context.beginPath()
    context.roundRect(71, panelY + 1, width - 142, 508, 33)
    context.clip()
    const sweepX = -230 + ((p * 2.5) % 1.8) * (width + 460)
    const panelGlint = context.createLinearGradient(sweepX - 150, 0, sweepX + 150, 0)
    panelGlint.addColorStop(0, "rgba(255,255,255,0)")
    panelGlint.addColorStop(.5, `${accent}12`)
    panelGlint.addColorStop(1, "rgba(255,255,255,0)")
    context.fillStyle = panelGlint
    context.fillRect(70, panelY, width - 140, 510)
    context.restore()
    context.fillStyle = accent
    sparkle(context, width / 2, panelY + 55, 12)
    revealText(context, card.recipient.trim(), panelY + 118, panelIn, { size: 39, minSize: 28, maxHeight: 80, fill: accent, weight: 600 })
    const messageIn = easeOut((p - .51) / .24)
    revealText(context, card.message.trim(), panelY + 275, messageIn, { size: 37, minSize: 22, maxHeight: 265, maxWidth: 760, fill: ivory })
    if (card.sender.trim()) {
      revealText(context, `— ${card.sender.trim()}`, panelY + 438, easeOut((p - .62) / .15), { size: 32, minSize: 23, maxHeight: 64, fill: accent, weight: 600 })
    }
    context.restore()
  }

  const drawOutroScene = () => {
    const enter = easeOut((p - .73) / .13)
    context.save()
    context.globalAlpha = outro
    const endBackground = context.createLinearGradient(0, 0, width, height)
    endBackground.addColorStop(0, "#21132d")
    endBackground.addColorStop(.55, "#120c1d")
    endBackground.addColorStop(1, "#301b31")
    context.fillStyle = endBackground
    context.fillRect(0, 0, width, height)
    const halo = context.createRadialGradient(width / 2, 335, 8, width / 2, 335, 430)
    halo.addColorStop(0, `${accent}62`)
    halo.addColorStop(1, `${accent}00`)
    context.fillStyle = halo
    context.fillRect(0, 0, width, 850)
    context.restore()

    const cardWidth = 560 + (1 - enter) * 170
    const cardHeight = 360 + (1 - enter) * 150
    const x = (width - cardWidth) / 2
    const y = 112 + (1 - enter) * 140
    drawPhotoCard(context, cover, x, y, cardWidth, cardHeight, accent, 1.1, (1 - enter) * -.035, p)
    revealText(context, card.title, 620, enter, { size: 58, minSize: 38, maxHeight: 125, fill: ivory, weight: 600 })
    if (card.recipient.trim()) {
      revealText(context, card.recipient.trim(), 710, enter, { size: 40, minSize: 28, maxHeight: 80, fill: accent, weight: 600 })
    }
    context.save()
    context.globalAlpha = outro * enter
    context.fillStyle = accent
    sparkle(context, width / 2, 883, 18)
    context.fillStyle = ivory
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.font = modern ? "700 54px Arial, sans-serif" : "700 54px Georgia, serif"
    context.fillText("TabrikUz", width / 2, 957)
    context.fillStyle = accent
    context.font = modern ? "600 29px Arial, sans-serif" : "600 29px Georgia, serif"
    context.fillText(shareLine[card.locale ?? "uz"], width / 2, 1015)
    context.restore()

    if (p > .79) {
      const burst = easeOut((p - .79) / .21)
      for (let index = 0; index < 36; index += 1) {
        const angle = (index * 137.508) * Math.PI / 180 + phase * .42
        const distance = 90 + burst * (320 + (index % 6) * 28)
        const cx = width / 2 + Math.cos(angle) * distance
        const cy = 660 + Math.sin(angle) * distance * .76
        context.save()
        context.globalAlpha = (1 - burst * .58) * outro
        context.fillStyle = index % 4 === 0 ? ivory : accent
        context.translate(cx, cy)
        context.rotate(angle + phase)
        context.fillRect(-4, -12, 8, 24)
        context.restore()
      }
    }
  }

  if (intro > 0) {
    context.save()
    context.globalAlpha = intro
    drawIntroScene()
    context.restore()
  }
  if (portrait > 0) {
    context.save()
    context.globalAlpha = portrait
    drawPortraitScene()
    context.restore()
  }
  if (letter > 0) {
    context.save()
    context.globalAlpha = letter
    drawMessageScene()
    context.restore()
  }
  if (outro > 0) {
    drawOutroScene()
  }
}

export async function exportGreetingVideo(
  card: CardArtwork,
  onProgress: (progress: number) => void,
  options = { seconds: 20, ratio: "4:5", effect: "snow", modern: false },
  signal?: AbortSignal,
): Promise<{ blob: Blob; extension: string }> {
  const withSound = Boolean(card.music || card.voice)
  const mime = supportedMedia(withSound)
  if (!mime) throw new Error("Animated video export is unavailable in this browser.")
  const audio = withSound ? new AudioContext() : null
  try {
    const [cover, clips] = await Promise.all([
      loadCover(card.image),
      Promise.all([
        ...(audio && card.music ? [decodeSound(audio, card.music, card.voice ? 0.19 : 0.85)] : []),
        ...(audio && card.voice ? [decodeSound(audio, card.voice, 0.95)] : []),
      ]),
      audio?.resume(),
    ])
    const { canvas, context } = canvasSurface(true)
    const output=document.createElement("canvas")
    const [w,h]=options.ratio==="9:16"?[1080,1920]:options.ratio==="1:1"?[1080,1080]:options.ratio==="16:9"?[1920,1080]:[1080,1350]
    output.width=w
    output.height=h
    const out=output.getContext("2d",{alpha:false})
    if(!out)throw Error("Canvas unavailable")
    const scale=Math.min(w/width,h/height)
    const backdrop=document.createElement("canvas")
    backdrop.width=w
    backdrop.height=h
    const bg=backdrop.getContext("2d")!
    const zoom=Math.max(w/cover.naturalWidth,h/cover.naturalHeight)*1.2
    bg.filter="blur(32px)"
    bg.drawImage(cover,(w-cover.naturalWidth*zoom)/2,(h-cover.naturalHeight*zoom)/2,cover.naturalWidth*zoom,cover.naturalHeight*zoom)
    bg.filter="none"
    bg.fillStyle="#100927aa"
    bg.fillRect(0,0,w,h)
    function paint(p:number){
      drawVideoFrame(context,cover,card,p,options.modern)
      out!.drawImage(backdrop,0,0)
      out!.drawImage(canvas,(w-width*scale)/2,(h-height*scale)/2,width*scale,height*scale)
      if(options.effect==="none")return
      out!.save()
      const snow=options.effect==="snow"
      out!.fillStyle=snow?"#fff":"#ffdb8d"
      for(let i=0;i<68;i++){
        const x=(i*.618%1)*w+Math.sin(p*6.28+i)*16
        const y=((i*.372+p*(snow?1:-1)+2)%1)*h
        out!.globalAlpha=(.55+.36*Math.cos(i+p*12))*(x>w*.14&&x<w*.86?.38:1)
        if(options.effect==="stars")sparkle(out!,x,(i*.372%1)*h,6+i%7)
        else{out!.beginPath();out!.arc(x,y,1+i%5,0,Math.PI*2);out!.fill()}
      }
      out!.restore()
    }
    if(signal?.aborted)throw Error("Cancelled")
    paint(0)
    const stream = output.captureStream(30)
    const sound = audio ? prepareAudio(audio, clips) : null
    if (sound) sound.target.stream.getAudioTracks().forEach((track) => stream.addTrack(track))
    const duration = Math.max(10, Math.min(30, options.seconds))*1000
    return await recordGreeting(stream, mime, duration, (progress) => {
      paint(progress)
      onProgress(progress)
    }, sound?.playAudio, signal)
  } finally {
    await audio?.close()
  }
}

function recordGreeting(
  stream: MediaStream,
  mime: string,
  duration: number,
  updateCard: (progress: number) => void,
  startAudio?: () => void,
  signal?: AbortSignal,
): Promise<{ blob: Blob; extension: string }> {
  return new Promise((resolve, reject) => {
    const chunks: Blob[] = []
    let frame = 0
    let recorder: MediaRecorder

    function cancel(){
      if(recorder?.state==="recording")recorder.stop()
      fail(new Error("Cancelled"))
    }
    function cleanup() {
      signal?.removeEventListener("abort",cancel)
      window.cancelAnimationFrame(frame)
      stream.getTracks().forEach((track) => track.stop())
    }

    function fail(error: Error) {
      cleanup()
      reject(error)
    }

    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 })
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data)
      }
      recorder.onerror = () => fail(new Error("The browser could not record the animation."))
      recorder.onstop = () => {
        cleanup()
        if (!chunks.length) {
          reject(new Error("The browser returned an empty recording."))
          return
        }
        const type = (recorder.mimeType || mime).split(";")[0]
        resolve({ blob: new Blob(chunks, { type }), extension: type === "video/mp4" ? "mp4" : "webm" })
      }
      signal?.addEventListener("abort",cancel,{once:true})
      recorder.start()
      startAudio?.()
      const started = performance.now()
      const update = (now: number) => {
        const progress = Math.min(1, (now - started) / duration)
        updateCard(progress)
        if (progress < 1) frame = requestAnimationFrame(update)
        else if (recorder.state === "recording") recorder.stop()
      }
      frame = requestAnimationFrame(update)
    } catch (error) {
      fail(error instanceof Error ? error : new Error("The recorder could not start."))
    }
  })
}

export function downloadGreeting(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
