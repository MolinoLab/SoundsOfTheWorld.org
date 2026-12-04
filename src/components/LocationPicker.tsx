import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

interface Props {
  lat: string
  lng: string
  onChange: (lat: number, lng: number) => void
}

const DEFAULT: [number, number] = [14, 12]

function parsePair(lat: string, lng: string): [number, number] | null {
  const a = Number(lat)
  const b = Number(lng)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  if (a < -90 || a > 90 || b < -180 || b > 180) return null
  return [a, b]
}

export function LocationPicker({ lat, lng, onChange }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapObj = useRef<L.Map | null>(null)
  const markerObj = useRef<L.Marker | null>(null)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!mapRef.current || mapObj.current) return

    const hadPoint = Boolean(parsePair(lat, lng))
    const start = parsePair(lat, lng) ?? DEFAULT
    const map = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView(start, hadPoint ? 5 : 2)

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map)

    const icon = L.divIcon({
      className: "admin-map-pin",
      html: "<span></span>",
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })

    const marker = L.marker(start, { draggable: true, icon }).addTo(map)

    const emit = (point: L.LatLng) => {
      onChangeRef.current(
        Number(point.lat.toFixed(6)),
        Number(point.lng.toFixed(6)),
      )
    }

    marker.on("dragend", () => emit(marker.getLatLng()))
    map.on("click", (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng)
      emit(event.latlng)
    })

    if (!hadPoint) emit(L.latLng(start[0], start[1]))

    mapObj.current = map
    markerObj.current = marker

    // Leaflet needs a layout pass when mounted in a form layout
    window.setTimeout(() => map.invalidateSize(), 80)

    return () => {
      map.remove()
      mapObj.current = null
      markerObj.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapObj.current
    const marker = markerObj.current
    const pair = parsePair(lat, lng)
    if (!map || !marker || !pair) return
    const current = marker.getLatLng()
    if (Math.abs(current.lat - pair[0]) < 1e-6 && Math.abs(current.lng - pair[1]) < 1e-6) {
      return
    }
    marker.setLatLng(pair)
    map.setView(pair, Math.max(map.getZoom(), 5))
  }, [lat, lng])

  return (
    <div className="admin-map-wrap">
      <p className="admin-map-hint">
        Haz clic en el mapa o arrastra el punto para fijar la ubicación.
      </p>
      <div ref={mapRef} className="admin-map" />
      <p className="admin-map-coords">
        {parsePair(lat, lng)
          ? `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`
          : "Sin punto aún"}
      </p>
    </div>
  )
}
