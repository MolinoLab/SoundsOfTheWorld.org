import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { GlobeHandle } from "./components/GlobeStage"

const GlobeStage = lazy(() =>
  import("./components/GlobeStage").then((mod) => ({ default: mod.GlobeStage })),
)
import { NowPlaying } from "./components/NowPlaying"
import { SidePanel } from "./components/SidePanel"
import { useLocale } from "./LocaleContext"
import { isLightMode, modeBasePath } from "./mode"
import type { CategoryId, Sound, SoundCatalog } from "./types"
import { CATEGORY_IDS } from "./types"
import { useAudioPlayer } from "./useAudioPlayer"

export default function App() {
  const light = useMemo(() => isLightMode(), [])
  const { locale, toggleLocale, t } = useLocale()
  const [sounds, setSounds] = useState<Sound[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enabled, setEnabled] = useState<CategoryId[]>([...CATEGORY_IDS])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [wandering, setWandering] = useState(false)
  const [menuOpen, setMenuOpen] = useState(
    () => window.matchMedia("(min-width: 900px)").matches,
  )

  const globeRef = useRef<GlobeHandle>(null)
  const wanderRef = useRef(false)
  const selectedRef = useRef<Sound | null>(null)
  const visibleRef = useRef<Sound[]>([])
  const queueRef = useRef<string[]>([])
  const focusRef = useRef<(sound: Sound, autoplay: boolean) => void>(() => {})
  const hashed = useRef(false)

  const onFinish = useCallback(() => {
    if (!wanderRef.current) return
    const pool = visibleRef.current
    if (pool.length === 0) return
    const next = takeNext(pool, selectedRef.current, queueRef)
    if (next) focusRef.current(next, true)
  }, [])

  const player = useAudioPlayer(onFinish)

  const visible = useMemo(() => {
    if (!sounds) return []
    if (enabled.length === 0) return sounds
    return sounds.filter((sound) => enabled.includes(sound.category))
  }, [sounds, enabled])

  const selected = sounds?.find((sound) => sound.id === selectedId) ?? null

  useEffect(() => {
    // Active layers changed: rebuild a fresh shuffle for the new pool
    queueRef.current = shuffleIds(visible.map((sound) => sound.id))
  }, [visible])

  useEffect(() => {
    selectedRef.current = selected
    visibleRef.current = visible
    focusRef.current = (sound, autoplay) => {
      selectedRef.current = sound
      setSelectedId(sound.id)
      // Pull this track out of the upcoming queue so it is not repeated soon
      queueRef.current = queueRef.current.filter((id) => id !== sound.id)
      globeRef.current?.flyTo(sound.lat, sound.lng)
      if (autoplay) {
        wanderRef.current = true
        setWandering(true)
      }
      player.load(sound.audioUrl, autoplay)
    }
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch("/data/sounds.json")
      .then((response) => {
        if (!response.ok) throw new Error("load")
        return response.json() as Promise<SoundCatalog>
      })
      .then((catalog) => {
        if (!cancelled) setSounds(catalog.sounds)
      })
      .catch(() => {
        if (!cancelled) setError("load")
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!sounds || hashed.current) return
    hashed.current = true
    const slug = decodeURIComponent(window.location.hash.replace(/^#/, ""))
    const found = sounds.find((sound) => sound.slug === slug)
    if (found) focusRef.current(found, false)
  }, [sounds])

  useEffect(() => {
    if (!selected) return
    const next = `${modeBasePath(light)}#${selected.slug}`
    if (`${window.location.pathname}${window.location.hash}` !== next) {
      history.replaceState(null, "", next)
    }
  }, [selected, light])

  function toggleCategory(id: CategoryId) {
    setEnabled((current) => {
      if (current.length === 0) {
        return CATEGORY_IDS.filter((item) => item !== id)
      }
      return current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    })
  }

  function toggleWander() {
    if (wanderRef.current) {
      wanderRef.current = false
      setWandering(false)
      player.pause()
      return
    }
    wanderRef.current = true
    setWandering(true)
    const current = selectedRef.current
    if (current) {
      player.play(current.audioUrl)
      return
    }
    const pool = visibleRef.current
    if (pool.length === 0) return
    const sound = takeNext(pool, null, queueRef)
    if (sound) focusRef.current(sound, true)
  }

  function stepSound() {
    const pool = visibleRef.current
    if (pool.length === 0) return
    const sound = takeNext(pool, selectedRef.current, queueRef)
    if (!sound) return
    wanderRef.current = true
    setWandering(true)
    focusRef.current(sound, true)
  }

  const stageClass = [
    "stage",
    menuOpen ? "menu-open" : "",
    light ? "is-light" : "",
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <div className={stageClass}>
      <Suspense fallback={null}>
        <GlobeStage
          ref={globeRef}
          sounds={visible}
          selectedId={selectedId}
          locale={locale}
          light={light}
          onSelect={(sound) => focusRef.current(sound, true)}
        />
      </Suspense>
      <div className="vignette" />

      <button
        type="button"
        className="lang-toggle"
        onClick={toggleLocale}
        aria-label={locale === "es" ? t("switchToEn") : t("switchToEs")}
        title={locale === "es" ? t("switchToEn") : t("switchToEs")}
      >
        {locale === "es" ? "EN" : "ES"}
      </button>

      <div className="site-logo" aria-hidden={menuOpen}>
        <img
          className="site-logo-title"
          src="/img/SoundsOfTheWorld-title.png"
          alt="Sounds of the World"
        />
        <img
          className="site-logo-circle"
          src="/img/SoundsOfTheWorld_circle.png"
          alt=""
          aria-hidden="true"
        />
      </div>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? t("close") : t("guide")}
      </button>

      {sounds ? (
        <SidePanel
          open={menuOpen}
          sounds={sounds}
          enabled={enabled}
          light={light}
          onToggle={toggleCategory}
        />
      ) : null}

      <NowPlaying
        sound={selected}
        wandering={wandering}
        canWander={Boolean(sounds?.length)}
        onToggleWander={toggleWander}
        onPrev={stepSound}
        onNext={stepSound}
        audioRef={player.audioRef}
        progress={player.progress}
        onSeek={player.seek}
      />

      {!sounds && !error ? (
        <div className="splash" role="status">
          <p className="kicker">Sounds of the World</p>
          <p>{light ? t("loadingLight") : t("loadingFull")}</p>
        </div>
      ) : null}

      {error ? (
        <div className="splash" role="alert">
          <p className="kicker">{t("archive")}</p>
          <p>{t("loadError")}</p>
          <button type="button" onClick={() => window.location.reload()}>
            {t("tryAgain")}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function shuffleIds(ids: string[]): string[] {
  const bag = [...ids]
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = bag[i]
    bag[i] = bag[j]!
    bag[j] = swap!
  }
  return bag
}

/** Follow a shuffled queue; only reshuffle when every active track has been heard. */
function takeNext(
  pool: Sound[],
  current: Sound | null,
  queueRef: { current: string[] },
): Sound | null {
  if (pool.length === 0) return null
  const byId = new Map(pool.map((sound) => [sound.id, sound]))
  queueRef.current = queueRef.current.filter((id) => byId.has(id) && id !== current?.id)

  if (queueRef.current.length === 0) {
    const remaining = pool
      .map((sound) => sound.id)
      .filter((id) => id !== current?.id)
    queueRef.current = shuffleIds(remaining.length ? remaining : pool.map((sound) => sound.id))
  }

  const nextId = queueRef.current.shift()
  if (!nextId) return current
  return byId.get(nextId) ?? current
}
