import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { GlobeHandle } from "./components/GlobeStage"

const GlobeStage = lazy(() =>
  import("./components/GlobeStage").then((mod) => ({ default: mod.GlobeStage })),
)
import { NowPlaying } from "./components/NowPlaying"
import { SidePanel } from "./components/SidePanel"
import { isLightMode, modeBasePath } from "./mode"
import type { CategoryId, Sound, SoundCatalog } from "./types"
import { CATEGORY_IDS } from "./types"
import { useSoundcloud } from "./useSoundcloud"

export default function App() {
  const light = useMemo(() => isLightMode(), [])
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
  const focusRef = useRef<(sound: Sound, autoplay: boolean) => void>(() => {})
  const hashed = useRef(false)

  const onFinish = useCallback(() => {
    if (!wanderRef.current) return
    const current = selectedRef.current
    const pool = visibleRef.current
    if (!current || pool.length === 0) return
    focusRef.current(pickNext(current, pool), true)
  }, [])

  const player = useSoundcloud(onFinish)

  const visible = useMemo(() => {
    if (!sounds) return []
    if (enabled.length === 0) return sounds
    return sounds.filter((sound) => enabled.includes(sound.category))
  }, [sounds, enabled])

  const selected = sounds?.find((sound) => sound.id === selectedId) ?? null

  useEffect(() => {
    selectedRef.current = selected
    visibleRef.current = visible
    focusRef.current = (sound, autoplay) => {
      selectedRef.current = sound
      setSelectedId(sound.id)
      globeRef.current?.flyTo(sound.lat, sound.lng)
      player.load(sound.audioId, autoplay)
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
        if (!response.ok) throw new Error("The archive did not load")
        return response.json() as Promise<SoundCatalog>
      })
      .then((catalog) => {
        if (!cancelled) setSounds(catalog.sounds)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : "The archive did not load")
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
      player.play(current.audioId)
      return
    }
    const pool = visibleRef.current
    if (pool.length === 0) return
    const sound = pool[Math.floor(Math.random() * pool.length)]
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
          light={light}
          onSelect={(sound) => focusRef.current(sound, true)}
        />
      </Suspense>
      <div className="vignette" />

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
        {menuOpen ? "Close" : "Guide"}
      </button>

      {sounds ? (
        <SidePanel
          open={menuOpen}
          sounds={sounds}
          enabled={enabled}
          light={light}
          onToggle={toggleCategory}
          onClose={() => setMenuOpen(false)}
        />
      ) : null}

      <NowPlaying
        sound={selected}
        wandering={wandering}
        canWander={Boolean(sounds?.length)}
        onToggleWander={toggleWander}
        iframeRef={player.iframeRef}
      />

      {!sounds && !error ? (
        <div className="splash" role="status">
          <p className="kicker">Sounds of the World</p>
          <p>{light ? "Loading the archive." : "Bringing the planet into earshot."}</p>
        </div>
      ) : null}

      {error ? (
        <div className="splash" role="alert">
          <p className="kicker">Archive</p>
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      ) : null}
    </div>
  )
}

function pickNext(current: Sound, pool: Sound[]): Sound {
  const sameCategory = pool.filter(
    (sound) => sound.category === current.category && sound.id !== current.id,
  )
  const others = pool.filter((sound) => sound.id !== current.id)
  const bag = sameCategory.length ? sameCategory : others.length ? others : pool
  return bag[Math.floor(Math.random() * bag.length)] ?? current
}
