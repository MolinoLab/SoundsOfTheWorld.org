import { detectLocale, type Locale } from "../src/i18n"
import type { Sound, SoundCatalog } from "../src/types"
import { loadImageTarget, startTracking, whenXr8, type ImageTargetData, type Xr8 } from "./tracking"
import { createPostcardPlayer, type PostcardPlayer } from "./youtube"
import "./styles.css"

const LOST_GRACE_MS = 600

const copy = {
  en: {
    play: "Play",
    loading: "Loading…",
    point: "Point the camera at the postcard",
    missing: "This link does not match a postcard.",
    noVideo: "This postcard does not have a film yet.",
    noTarget: "This postcard is not ready for the camera yet.",
    engine: "The AR engine could not be loaded.",
    film: "The film could not be loaded.",
    listen: "Listen on the map",
    credit: "AR by 8th Wall",
  },
  es: {
    play: "Reproducir",
    loading: "Cargando…",
    point: "Enfoca la postal",
    missing: "Este enlace no corresponde a una postal.",
    noVideo: "Esta postal todavía no tiene vídeo.",
    noTarget: "Esta postal todavía no está preparada para la cámara.",
    engine: "No se pudo cargar el motor de realidad aumentada.",
    film: "No se pudo cargar el vídeo.",
    listen: "Escuchar en el mapa",
    credit: "AR con 8th Wall",
  },
} as const

const locale = detectLocale()
const text = copy[locale]
document.documentElement.lang = locale

const gate = mustGet("gate")
const title = mustGet("title")
const place = mustGet("place")
const play = mustGet("play") as HTMLButtonElement
const playLabel = mustGet("play-label")
const hint = mustGet("hint")
const yt = mustGet("yt")
const fallback = mustGet("fallback")
const fallbackText = mustGet("fallback-text")
const fallbackLink = mustGet("fallback-link") as HTMLAnchorElement

mustGet("brand").textContent = "Sounds of the World"
mustGet("credit").textContent = text.credit
hint.textContent = text.point
playLabel.textContent = text.loading
fallbackLink.textContent = text.listen

void boot()

async function boot() {
  const id = new URLSearchParams(window.location.search).get("id")?.trim() ?? ""
  if (!id) {
    showFallback(text.missing, "/")
    return
  }

  let sound: Sound
  try {
    sound = await loadSound(id)
  } catch {
    showFallback(text.missing, "/")
    return
  }

  const mapHref = `/#${encodeURIComponent(sound.slug)}`
  title.textContent = soundName(sound, locale)
  place.textContent = soundPlace(sound, locale)
  const art = sound.cardImage || sound.artworkUrl
  if (art) gate.style.backgroundImage = `url("${art}")`

  if (!sound.videoId) {
    showFallback(text.noVideo, mapHref)
    return
  }

  const targetName = sound.arTarget || sound.slug
  const player = createPostcardPlayer(sound.videoId)

  let target: ImageTargetData
  try {
    target = await loadImageTarget(targetName)
  } catch {
    showFallback(text.noTarget, mapHref)
    return
  }

  let xr: Xr8
  try {
    xr = await Promise.race([
      whenXr8(),
      rejectAfter(20000),
    ])
  } catch {
    showFallback(text.engine, mapHref)
    return
  }

  if (!window.XRExtras) {
    showFallback(text.engine, mapHref)
    return
  }

  try {
    await Promise.race([player.ready, rejectAfter(20000)])
  } catch {
    showFallback(text.film, mapHref)
    return
  }

  playLabel.textContent = text.play
  play.disabled = false
  play.addEventListener("click", () => begin(xr, target, player), { once: true })
}

function begin(xr: Xr8, target: ImageTargetData, player: PostcardPlayer) {
  const canvas = mustGet("camerafeed")
  if (!(canvas instanceof HTMLCanvasElement)) return

  player.prime()

  let lostTimer = 0
  const cancelLost = () => {
    window.clearTimeout(lostTimer)
    lostTimer = 0
  }

  try {
    startTracking({
      xr,
      canvas,
      target,
      onFound: () => {
        cancelLost()
        hint.hidden = true
        yt.classList.add("is-live")
        yt.setAttribute("aria-hidden", "false")
        player.play()
      },
      onUpdated: () => {
        cancelLost()
      },
      onLost: () => {
        cancelLost()
        lostTimer = window.setTimeout(() => {
          player.pause()
          yt.classList.remove("is-live")
          yt.setAttribute("aria-hidden", "true")
          hint.hidden = false
        }, LOST_GRACE_MS)
      },
    })
  } catch {
    showFallback(text.engine, `/#${encodeURIComponent(target.name)}`)
    return
  }

  gate.hidden = true
  hint.hidden = false
}

async function loadSound(id: string): Promise<Sound> {
  const response = await fetch("/data/sounds.json")
  if (!response.ok) throw new Error("catalog")
  const catalog = (await response.json()) as SoundCatalog
  const sound = catalog.sounds.find((item) => item.slug === id || item.id === id)
  if (!sound) throw new Error("missing")
  return sound
}

function showFallback(message: string, href: string) {
  if (gate.style.backgroundImage) {
    fallback.style.backgroundImage = gate.style.backgroundImage
  }
  gate.hidden = true
  hint.hidden = true
  fallbackText.textContent = message
  fallbackLink.href = href
  fallback.hidden = false
}

function soundName(sound: Sound, current: Locale) {
  return current === "es" ? (sound.nameEs ?? sound.name) : sound.name
}

function soundPlace(sound: Sound, current: Locale) {
  return current === "es" ? (sound.locationEs ?? sound.location) : sound.location
}

function rejectAfter(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    window.setTimeout(() => reject(new Error("timeout")), ms)
  })
}

function mustGet(id: string): HTMLElement {
  const node = document.getElementById(id)
  if (!node) throw new Error(`#${id}`)
  return node
}
