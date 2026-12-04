import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react"
import Globe, { type GlobeMethods } from "react-globe.gl"
import { categoryById } from "../categories"
import type { Locale } from "../i18n"
import type { Sound } from "../types"

export interface GlobeHandle {
  flyTo: (lat: number, lng: number) => void
}

interface Marker extends Sound {
  color: string
  selected: boolean
}

interface Props {
  sounds: Sound[]
  selectedId: string | null
  onSelect: (sound: Sound) => void
  locale?: Locale
  /** Quiet presentation: no camera tweens, auto-rotate, intro or rings. */
  light?: boolean
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export const GlobeStage = forwardRef<GlobeHandle, Props>(function GlobeStage(
  { sounds, selectedId, onSelect, locale = "en", light = false },
  ref,
) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined)
  const onSelectRef = useRef(onSelect)
  const lightRef = useRef(light)
  const localeRef = useRef(locale)
  const selectedIdRef = useRef(selectedId)
  const soundsRef = useRef(sounds)
  const ready = useRef(false)
  const queued = useRef<{ lat: number; lng: number } | null>(null)
  const orbitRaf = useRef(0)
  const orbitAngle = useRef(0)
  const flyingUntil = useRef(0)
  const size = useViewport()
  const quiet = light || prefersReducedMotion()

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    lightRef.current = light
    localeRef.current = locale
    selectedIdRef.current = selectedId
    soundsRef.current = sounds
  }, [light, locale, selectedId, sounds])

  useEffect(() => {
    lightRef.current = light
    const globe = globeRef.current
    if (!globe || !ready.current) return
    const controls = globe.controls()
    const silent = light || prefersReducedMotion()
    // Full-globe spin only when nothing is selected
    controls.autoRotate = !silent && !selectedId
    controls.enableDamping = !silent
  }, [light, selectedId])

  const markers = useMemo<Marker[]>(
    () =>
      sounds.map((sound) => ({
        ...sound,
        name: locale === "es" ? (sound.nameEs ?? sound.name) : sound.name,
        location:
          locale === "es" ? (sound.locationEs ?? sound.location) : sound.location,
        color: categoryById(sound.category).color,
        selected: sound.id === selectedId,
      })),
    [sounds, selectedId, locale],
  )

  function flyTo(lat: number, lng: number) {
    const globe = globeRef.current
    if (!globe || !ready.current) {
      queued.current = { lat, lng }
      return
    }
    const controls = globe.controls()
    const silent = lightRef.current || prefersReducedMotion()
    controls.autoRotate = false
    orbitAngle.current = 0
    if (silent) {
      flyingUntil.current = 0
      globe.pointOfView({ lat, lng, altitude: 0.68 }, 0)
      return
    }
    // Short arc: lift a little, then settle on the point
    const from = globe.pointOfView()
    const lift = Math.min(1.55, Math.max((from.altitude ?? 1) + 0.35, 1.05))
    flyingUntil.current = Date.now() + 1500
    globe.pointOfView({ lat, lng, altitude: lift }, 750)
    window.setTimeout(() => {
      globe.pointOfView({ lat, lng, altitude: 0.68 }, 750)
    }, 750)
  }

  useImperativeHandle(ref, () => ({ flyTo }), [])

  // Local orbit around the selected POI while listening
  useEffect(() => {
    const globe = globeRef.current
    if (!globe || !ready.current) return

    cancelAnimationFrame(orbitRaf.current)

    const silent = light || prefersReducedMotion()
    const controls = globe.controls()

    if (!selectedId || silent) {
      controls.autoRotate = !silent
      return
    }

    controls.autoRotate = false
    const sound = sounds.find((item) => item.id === selectedId)
    if (!sound) return

    // Barely-there drift so the scene does not feel locked, without circling the POI
    const radiusLat = 0.12
    const radiusLng = 0.22
    const speed = 0.0022
    let last = performance.now()

    const tick = (now: number) => {
      const currentId = selectedIdRef.current
      const current = soundsRef.current.find((item) => item.id === currentId)
      if (!current || lightRef.current || prefersReducedMotion()) return

      if (now < flyingUntil.current) {
        last = now
        orbitRaf.current = requestAnimationFrame(tick)
        return
      }

      const dt = Math.min(40, now - last)
      last = now
      orbitAngle.current += speed * (dt / 16.67)
      const t = orbitAngle.current
      globe.pointOfView({
        lat: current.lat + Math.sin(t) * radiusLat,
        lng: current.lng + Math.cos(t) * radiusLng,
        altitude: 0.68,
      })
      orbitRaf.current = requestAnimationFrame(tick)
    }

    orbitRaf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(orbitRaf.current)
  }, [selectedId, sounds, light])

  function onReady() {
    const globe = globeRef.current
    if (!globe) return
    ready.current = true
    const controls = globe.controls()
    const silent = lightRef.current || prefersReducedMotion()
    controls.autoRotate = !silent && !selectedIdRef.current
    controls.autoRotateSpeed = 0.22
    controls.enableDamping = !silent
    controls.dampingFactor = 0.06
    globe.pointOfView({ lat: 14, lng: 12, altitude: 2.35 })
    const pending = queued.current
    if (pending) {
      queued.current = null
      flyTo(pending.lat, pending.lng)
    }
  }

  // Stable identity — a new function each render would wipe and recreate every pin
  const makePin = useCallback(
    (datum: object) => pinElement(datum as Marker, onSelectRef),
    [],
  )

  return (
    <div className="globe-wrap">
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor="#05060a"
        backgroundImageUrl="/textures/night-sky.png"
        globeImageUrl="/textures/earth-night.jpg"
        bumpImageUrl="/textures/earth-topology.png"
        showAtmosphere
        atmosphereColor="#e2b657"
        atmosphereAltitude={0.18}
        animateIn={!quiet}
        onGlobeReady={onReady}
        htmlElementsData={markers}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.01}
        htmlTransitionDuration={0}
        htmlElement={makePin}
      />
    </div>
  )
})

function pinElement(
  marker: Marker,
  onSelectRef: { current: (sound: Sound) => void },
): HTMLButtonElement {
  const button = document.createElement("button")
  button.type = "button"
  // Root must not animate transform — CSS2D sets it every frame to stick to the globe
  button.className = marker.selected ? "pin is-selected" : "pin"
  button.style.setProperty("--pin-color", marker.color)
  button.setAttribute("aria-label", `${marker.name}, ${marker.location}`)

  const dot = document.createElement("span")
  dot.className = "pin-dot"
  button.appendChild(dot)

  const label = document.createElement("span")
  label.className = "pin-title"
  label.textContent = marker.name
  button.appendChild(label)

  button.addEventListener("click", (event) => {
    event.stopPropagation()
    onSelectRef.current(marker)
  })
  return button
}

function useViewport() {
  const [size, setSize] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }))

  useEffect(() => {
    const onResize = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  return size
}
