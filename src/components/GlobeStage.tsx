import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react"
import Globe, { type GlobeMethods } from "react-globe.gl"
import { categoryById } from "../categories"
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
  /** Quiet presentation: no camera tweens, auto-rotate, intro or rings. */
  light?: boolean
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export const GlobeStage = forwardRef<GlobeHandle, Props>(function GlobeStage(
  { sounds, selectedId, onSelect, light = false },
  ref,
) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined)
  const onSelectRef = useRef(onSelect)
  const lightRef = useRef(light)
  const ready = useRef(false)
  const queued = useRef<{ lat: number; lng: number } | null>(null)
  const size = useViewport()
  const quiet = light || prefersReducedMotion()

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    lightRef.current = light
    const globe = globeRef.current
    if (!globe || !ready.current) return
    const controls = globe.controls()
    controls.autoRotate = !light && !prefersReducedMotion()
    controls.enableDamping = !light
  }, [light])

  const markers = useMemo<Marker[]>(
    () =>
      sounds.map((sound) => ({
        ...sound,
        color: categoryById(sound.category).color,
        selected: sound.id === selectedId,
      })),
    [sounds, selectedId],
  )

  const selected = markers.find((marker) => marker.selected) ?? null

  function flyTo(lat: number, lng: number) {
    const globe = globeRef.current
    if (!globe || !ready.current) {
      queued.current = { lat, lng }
      return
    }
    const controls = globe.controls()
    const silent = lightRef.current || prefersReducedMotion()
    controls.autoRotate = false
    const duration = silent ? 0 : 1600
    globe.pointOfView({ lat, lng, altitude: 0.68 }, duration)
    window.setTimeout(() => {
      if (!lightRef.current && !prefersReducedMotion()) controls.autoRotate = true
    }, duration + 120)
  }

  useImperativeHandle(ref, () => ({ flyTo }), [])

  function onReady() {
    const globe = globeRef.current
    if (!globe) return
    ready.current = true
    const controls = globe.controls()
    const silent = lightRef.current || prefersReducedMotion()
    controls.autoRotate = !silent
    controls.autoRotateSpeed = 0.42
    controls.enableDamping = !silent
    controls.dampingFactor = 0.08
    globe.pointOfView({ lat: 14, lng: 12, altitude: 2.35 })
    const pending = queued.current
    if (pending) {
      queued.current = null
      flyTo(pending.lat, pending.lng)
    }
  }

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
        pointsData={markers}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointAltitude={0.012}
        pointRadius={0.7}
        pointResolution={quiet ? 6 : 12}
        pointsMerge={false}
        htmlElementsData={markers}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.02}
        htmlTransitionDuration={quiet ? 0 : 350}
        htmlElement={(datum) => pinElement(datum as Marker, onSelectRef)}
        onPointClick={(point) => onSelectRef.current(point as Sound)}
        ringsData={quiet ? [] : selected ? [selected] : []}
        ringLat="lat"
        ringLng="lng"
        ringColor={(datum: object) => fade((datum as Marker).color)}
        ringMaxRadius={5.5}
        ringPropagationSpeed={2.2}
        ringRepeatPeriod={1100}
        ringAltitude={0.012}
      />
    </div>
  )
})

function fade(hex: string): (t: number) => string {
  const value = hex.replace("#", "")
  const r = Number.parseInt(value.slice(0, 2), 16)
  const g = Number.parseInt(value.slice(2, 4), 16)
  const b = Number.parseInt(value.slice(4, 6), 16)
  return (t: number) => `rgba(${r}, ${g}, ${b}, ${Math.max(0, 1 - t).toFixed(3)})`
}

function pinElement(
  marker: Marker,
  onSelectRef: { current: (sound: Sound) => void },
): HTMLButtonElement {
  const button = document.createElement("button")
  button.type = "button"
  button.className = marker.selected ? "pin is-selected" : "pin"
  button.style.color = marker.color
  button.style.background = marker.color
  button.setAttribute("aria-label", `${marker.name}, ${marker.location}`)
  button.title = `${marker.name} — ${marker.location}`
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
