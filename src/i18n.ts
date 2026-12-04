import type { CategoryId } from "./types"

export type Locale = "en" | "es"

const STORAGE_KEY = "sotw-locale"

export function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "en" || stored === "es") return stored
  } catch {
    /* ignore */
  }
  const langs = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  return langs.some((lang) => lang.toLowerCase().startsWith("es")) ? "es" : "en"
}

export function persistLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    /* ignore */
  }
  document.documentElement.lang = locale
}

type Dict = Record<string, string>

const en: Dict = {
  guide: "Guide",
  close: "Close",
  lede:
    "A map made to share the sonorous wealth of the planet. Street music, soundscapes, nature, prayers and poems, recorded close to home and far from it.",
  listenByPlace: "Listen by place",
  everyRecording: "Every recording is on the globe.",
  oneLayer: "One layer lit. Turn them all off to see the whole archive.",
  nLayers: "{n} layers lit. Turn them all off to see the whole archive.",
  credit:
    "Field recordings by {author}. Shared under {license}.",
  wantMotion: "Want the full motion?",
  openAnimated: "Open the animated version",
  preferQuiet: "Prefer a quieter page?",
  openLight: "Open the light version",
  inviteKicker: "Nineteen places",
  inviteTitle: "Touch a point on the planet.",
  inviteBody: "Or press play and let the map choose the next recording when one ends.",
  play: "Play",
  pause: "Pause",
  playHint: "Start a walk through the sounds you have switched on.",
  pauseHint: "Stops when you say so. Otherwise the next place begins on its own.",
  prev: "Previous sound",
  next: "Next sound",
  seek: "Seek",
  onSoundCloud: "On SoundCloud",
  film: "Video",
  expandFilm: "Expand",
  shrinkFilm: "Shrink",
  loadingLight: "Loading the archive.",
  loadingFull: "Bringing the planet into earshot.",
  archive: "Archive",
  tryAgain: "Try again",
  loadError: "The archive did not load",
  nowPlaying: "Now playing",
  about: "About Sounds of the World",
  switchToEn: "Switch to English",
  switchToEs: "Cambiar a español",
  cat_soundscapes: "Soundscapes",
  cat_street_music: "Street music",
  cat_nature: "Nature",
  cat_people_praying: "People praying",
  cat_poems: "Poems",
  blurb_soundscapes:
    "Towns and cities, markets and kitchens. Places heard from the inside.",
  blurb_street_music: "Musicians giving their art away on streets, parks and squares.",
  blurb_nature: "Elements, plants and animals, without a human hand in the mix.",
  blurb_people_praying: "Voices gathered in prayer, in churches and during holy nights.",
  blurb_poems: "Spoken poems, tied to the place they were recorded.",
}

const es: Dict = {
  guide: "Guía",
  close: "Cerrar",
  lede:
    "Un mapa para compartir la riqueza sonora del planeta. Música callejera, paisajes sonoros, naturaleza, rezos y poemas, grabados cerca y lejos de casa.",
  listenByPlace: "Escuchar por lugar",
  everyRecording: "Todas las grabaciones están en el globo.",
  oneLayer: "Una capa activa. Apágalas todas para ver el archivo completo.",
  nLayers: "{n} capas activas. Apágalas todas para ver el archivo completo.",
  credit:
    "Grabaciones de {author}. Compartido bajo {license}.",
  wantMotion: "¿Quieres el movimiento completo?",
  openAnimated: "Abrir la versión animada",
  preferQuiet: "¿Prefieres una página más quieta?",
  openLight: "Abrir la versión light",
  inviteKicker: "Diecinueve lugares",
  inviteTitle: "Toca un punto del planeta.",
  inviteBody: "O pulsa play y deja que el mapa elija la siguiente grabación al terminar.",
  play: "Play",
  pause: "Pausa",
  playHint: "Empieza un paseo por los sonidos que tienes encendidos.",
  pauseHint: "Se detiene cuando tú lo digas. Si no, el siguiente lugar empieza solo.",
  prev: "Sonido anterior",
  next: "Sonido siguiente",
  seek: "Buscar en el audio",
  onSoundCloud: "En SoundCloud",
  film: "Video",
  expandFilm: "Ampliar",
  shrinkFilm: "Reducir",
  loadingLight: "Cargando el archivo.",
  loadingFull: "Acercando el planeta al oído.",
  archive: "Archivo",
  tryAgain: "Reintentar",
  loadError: "El archivo no se pudo cargar",
  nowPlaying: "Sonando ahora",
  about: "Sobre Sounds of the World",
  switchToEn: "Switch to English",
  switchToEs: "Cambiar a español",
  cat_soundscapes: "Paisajes sonoros",
  cat_street_music: "Música callejera",
  cat_nature: "Naturaleza",
  cat_people_praying: "Gente rezando",
  cat_poems: "Poemas",
  blurb_soundscapes:
    "Pueblos y ciudades, mercados y cocinas. Lugares escuchados desde dentro.",
  blurb_street_music: "Músicos que regalan su arte en calles, parques y plazas.",
  blurb_nature: "Elementos, plantas y animales, sin mano humana en la mezcla.",
  blurb_people_praying: "Voces reunidas en oración, en iglesias y noches sagradas.",
  blurb_poems: "Poemas hablados, unidos al lugar donde se grabaron.",
}

const catalogs: Record<Locale, Dict> = { en, es }

const catKey: Record<CategoryId, { label: string; blurb: string }> = {
  soundscapes: { label: "cat_soundscapes", blurb: "blurb_soundscapes" },
  "street-music": { label: "cat_street_music", blurb: "blurb_street_music" },
  nature: { label: "cat_nature", blurb: "blurb_nature" },
  "people-praying": { label: "cat_people_praying", blurb: "blurb_people_praying" },
  poems: { label: "cat_poems", blurb: "blurb_poems" },
}

export function t(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  let text = catalogs[locale][key] ?? catalogs.en[key] ?? key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
  }
  return text
}

export function categoryCopy(locale: Locale, id: CategoryId) {
  const keys = catKey[id]
  return {
    label: t(locale, keys.label),
    blurb: t(locale, keys.blurb),
  }
}
