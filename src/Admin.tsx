import { useEffect, useMemo, useState, type FormEvent } from "react"
import { CATEGORIES } from "./categories"
import { LocationPicker } from "./components/LocationPicker"
import type { CategoryId, Sound, SoundCatalog } from "./types"

const TOKEN_KEY = "sotw-admin-token"

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

type FormState = {
  name: string
  slug: string
  description: string
  nameEs: string
  descriptionEs: string
  locationEs: string
  date: string
  category: CategoryId
  lat: string
  lng: string
  location: string
  tags: string
  permalink: string
  videoId: string
}

const emptyForm = (): FormState => ({
  name: "",
  slug: "",
  description: "",
  nameEs: "",
  descriptionEs: "",
  locationEs: "",
  date: "",
  category: "soundscapes",
  lat: "",
  lng: "",
  location: "",
  tags: "",
  permalink: "",
  videoId: "",
})

function fromSound(sound: Sound): FormState {
  return {
    name: sound.name,
    slug: sound.slug,
    description: sound.description,
    nameEs: sound.nameEs ?? "",
    descriptionEs: sound.descriptionEs ?? "",
    locationEs: sound.locationEs ?? "",
    date: sound.date,
    category: sound.category,
    lat: String(sound.lat),
    lng: String(sound.lng),
    location: sound.location,
    tags: sound.tags.join(", "),
    permalink: sound.permalink ?? "",
    videoId: sound.videoId ?? "",
  }
}

export function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "")
  const [draft, setDraft] = useState("")
  const [sounds, setSounds] = useState<Sound[]>([])
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [slugTouched, setSlugTouched] = useState(false)

  const authed = token.length > 0
  const editing = Boolean(editingId)

  useEffect(() => {
    if (!authed) return
    void loadSounds(token, setSounds, setError)
  }, [authed, token])

  const suggested = useMemo(() => slugify(form.name), [form.name])
  const slugValue = editing || slugTouched ? form.slug : suggested

  async function unlock(event: FormEvent) {
    event.preventDefault()
    const next = draft.trim()
    if (!next) return
    setError(null)
    const ok = await loadSounds(next, setSounds, setError)
    if (!ok) return
    sessionStorage.setItem(TOKEN_KEY, next)
    setToken(next)
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken("")
    setSounds([])
    resetForm()
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setSlugTouched(false)
  }

  function editSound(sound: Sound) {
    setEditingId(sound.id)
    setForm(fromSound(sound))
    setSlugTouched(true)
    setError(null)
    setNote(null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNote(null)
    const formEl = event.currentTarget
    const data = new FormData(formEl)
    data.set("name", form.name)
    data.set("slug", slugValue.trim())
    data.set("description", form.description)
    data.set("nameEs", form.nameEs)
    data.set("descriptionEs", form.descriptionEs)
    data.set("locationEs", form.locationEs)
    data.set("date", form.date)
    data.set("category", form.category)
    data.set("lat", form.lat)
    data.set("lng", form.lng)
    data.set("location", form.location)
    data.set("tags", form.tags)
    data.set("permalink", form.permalink)
    data.set("videoId", form.videoId)

    // Drop empty file fields so the API keeps existing media on edit
    for (const key of ["audio", "artwork"] as const) {
      const file = data.get(key)
      if (file instanceof File && file.size === 0) data.delete(key)
    }

    setBusy(true)
    try {
      const endpoint = editing
        ? `/api/admin/sounds/${encodeURIComponent(editingId!)}`
        : "/api/admin/sounds"
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: data,
      })
      const body = (await response.json()) as { error?: string; sound?: Sound }
      if (!response.ok) throw new Error(body.error || "No se pudo guardar")
      setNote(editing ? `Actualizado: ${body.sound?.name}` : `Añadido: ${body.sound?.name}`)
      formEl.reset()
      resetForm()
      await loadSounds(token, setSounds, setError)
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-wrap">
        <header className="admin-head">
          <h1>{editing ? "Editar sonido" : "Nuevo sonido"}</h1>
          <a href="/">Volver al mapa</a>
        </header>

        {!authed ? (
          <form className="admin-gate" onSubmit={unlock}>
            <label>
              Token
              <input
                type="password"
                value={draft}
                autoComplete="current-password"
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            {error ? <p className="admin-error">{error}</p> : null}
            <button type="submit">Entrar</button>
          </form>
        ) : (
          <>
            <form className="admin-form" onSubmit={submit}>
              <label>
                Nombre (EN)
                <input
                  name="name"
                  required
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                />
              </label>
              <label>
                Slug
                <input
                  name="slug"
                  required
                  value={slugValue}
                  disabled={editing}
                  onChange={(event) => {
                    setSlugTouched(true)
                    setField("slug", slugify(event.target.value))
                  }}
                />
              </label>
              <label>
                Descripción (EN)
                <textarea
                  name="description"
                  required
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                />
              </label>
              <label>
                Nombre (ES)
                <input
                  name="nameEs"
                  value={form.nameEs}
                  onChange={(event) => setField("nameEs", event.target.value)}
                />
              </label>
              <label>
                Descripción (ES)
                <textarea
                  name="descriptionEs"
                  value={form.descriptionEs}
                  onChange={(event) => setField("descriptionEs", event.target.value)}
                />
              </label>
              <label>
                Lugar (ES)
                <input
                  name="locationEs"
                  value={form.locationEs}
                  onChange={(event) => setField("locationEs", event.target.value)}
                />
              </label>
              <div className="admin-grid">
                <label>
                  Fecha
                  <input
                    name="date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(event) => setField("date", event.target.value)}
                  />
                </label>
                <label>
                  Categoría
                  <select
                    name="category"
                    required
                    value={form.category}
                    onChange={(event) => setField("category", event.target.value as CategoryId)}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id as CategoryId}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Lugar (EN)
                <input
                  name="location"
                  required
                  placeholder="Kilifi, Kenya"
                  value={form.location}
                  onChange={(event) => setField("location", event.target.value)}
                />
              </label>
              <input name="lat" type="hidden" value={form.lat} required />
              <input name="lng" type="hidden" value={form.lng} required />
              <LocationPicker
                lat={form.lat}
                lng={form.lng}
                onChange={(lat, lng) => {
                  setForm((current) => ({
                    ...current,
                    lat: String(lat),
                    lng: String(lng),
                  }))
                }}
              />
              <label>
                Etiquetas
                <input
                  name="tags"
                  placeholder="market, mali"
                  value={form.tags}
                  onChange={(event) => setField("tags", event.target.value)}
                />
              </label>
              <div className="admin-grid">
                <label>
                  SoundCloud (opcional)
                  <input
                    name="permalink"
                    type="url"
                    placeholder="https://"
                    value={form.permalink}
                    onChange={(event) => setField("permalink", event.target.value)}
                  />
                </label>
                <label>
                  YouTube id (opcional)
                  <input
                    name="videoId"
                    value={form.videoId}
                    onChange={(event) => setField("videoId", event.target.value)}
                  />
                </label>
              </div>
              <div className="admin-grid">
                <label>
                  Audio {editing ? "(opcional)" : ""}
                  <input
                    name="audio"
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/mp4,.mp3,.ogg,.wav,.m4a"
                    required={!editing}
                  />
                </label>
                <label>
                  Imagen {editing ? "(opcional)" : ""}
                  <input
                    name="artwork"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required={!editing}
                  />
                </label>
              </div>
              {error ? <p className="admin-error">{error}</p> : null}
              {note ? <p className="admin-note">{note}</p> : null}
              <div className="admin-actions">
                <button type="submit" disabled={busy}>
                  {busy ? "Guardando…" : editing ? "Guardar cambios" : "Añadir sonido"}
                </button>
                {editing ? (
                  <button type="button" onClick={resetForm}>
                    Cancelar
                  </button>
                ) : null}
                <button type="button" onClick={logout}>
                  Salir
                </button>
              </div>
            </form>

            <section className="admin-list" aria-label="Sonidos">
              <h2 className="kicker">En el archivo</h2>
              <ul>
                {sounds.map((sound) => (
                  <li key={sound.id}>
                    <button type="button" className="admin-edit" onClick={() => editSound(sound)}>
                      <span>
                        {sound.name}
                        {sound.videoId ? " · film" : ""}
                      </span>
                      <small>{sound.slug}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

async function loadSounds(
  token: string,
  setSounds: (sounds: Sound[]) => void,
  setError: (message: string | null) => void,
): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/sounds", {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (response.status === 401) {
      setError("Token incorrecto")
      return false
    }
    if (!response.ok) throw new Error("No se pudo leer el archivo")
    const body = (await response.json()) as SoundCatalog
    setSounds(body.sounds)
    setError(null)
    return true
  } catch (reason: unknown) {
    setError(reason instanceof Error ? reason.message : "No se pudo leer el archivo")
    return false
  }
}
