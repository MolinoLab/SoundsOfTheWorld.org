import crypto from "node:crypto"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import Busboy from "busboy"

const PORT = Number(process.env.PORT || 8787)
const ROOT = process.env.HTML_ROOT || "/html"
const TOKEN = process.env.SOUNDS_ADMIN_TOKEN || ""
const CATALOG = path.join(ROOT, "data", "sounds.json")
const CATEGORIES = new Set([
  "soundscapes",
  "street-music",
  "nature",
  "people-praying",
  "poems",
])

const AUDIO_EXT = new Map([
  ["audio/mpeg", ".mp3"],
  ["audio/mp3", ".mp3"],
  ["audio/ogg", ".ogg"],
  ["audio/wav", ".wav"],
  ["audio/x-wav", ".wav"],
  ["audio/mp4", ".m4a"],
  ["audio/x-m4a", ".m4a"],
])

const IMAGE_EXT = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
])

function json(res, code, body) {
  const payload = JSON.stringify(body)
  res.writeHead(code, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
    "cache-control": "no-store",
  })
  res.end(payload)
}

function authorized(req) {
  if (!TOKEN) return false
  const header = String(req.headers.authorization || "")
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : ""
  const a = Buffer.from(given)
  const b = Buffer.from(TOKEN)
  if (a.length !== b.length || a.length === 0) return false
  return crypto.timingSafeEqual(a, b)
}

function readCatalog() {
  const data = JSON.parse(fs.readFileSync(CATALOG, "utf8"))
  if (!Array.isArray(data.sounds)) throw new Error("catalogo invalido")
  return data
}

function writeCatalog(catalog) {
  fs.copyFileSync(CATALOG, `${CATALOG}.bak`)
  const tmp = `${CATALOG}.tmp`
  fs.writeFileSync(tmp, `${JSON.stringify(catalog, null, 2)}\n`)
  fs.renameSync(tmp, CATALOG)
}

function slugOk(slug) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80
}

function extFrom(file, table) {
  const fromMime = table.get(file.mime)
  if (fromMime) return fromMime
  const lower = path.extname(file.filename || "").toLowerCase()
  if ([...table.values()].includes(lower) || lower === ".jpeg") {
    return lower === ".jpeg" ? ".jpg" : lower
  }
  return ""
}

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    let bb
    try {
      bb = Busboy({
        headers: req.headers,
        limits: { files: 2, fileSize: 80 * 1024 * 1024, fields: 32, fieldSize: 16 * 1024 },
      })
    } catch {
      reject(new Error("se esperaba multipart"))
      return
    }

    const fields = {}
    const files = {}
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"))
    const writes = []
    let tooBig = false

    bb.on("field", (name, value) => {
      fields[name] = String(value)
    })
    bb.on("file", (name, stream, info) => {
      if (name !== "audio" && name !== "artwork") {
        stream.resume()
        return
      }
      // Empty file inputs still fire; skip zero uploads by buffering later via size
      const dest = path.join(tmpDir, name)
      files[name] = { dest, mime: info.mimeType || "", filename: info.filename || "" }
      const out = fs.createWriteStream(dest)
      writes.push(
        new Promise((ok, fail) => {
          out.on("finish", ok)
          out.on("error", fail)
        }),
      )
      stream.on("limit", () => {
        tooBig = true
        stream.resume()
      })
      stream.pipe(out)
    })
    bb.on("error", (error) => {
      fs.rmSync(tmpDir, { recursive: true, force: true })
      reject(error instanceof Error ? error : new Error("subida invalida"))
    })
    bb.on("finish", () => {
      Promise.all(writes)
        .then(() => {
          if (tooBig) throw new Error("archivo demasiado grande")
          // Drop empty uploads
          for (const key of Object.keys(files)) {
            const stat = fs.statSync(files[key].dest)
            if (stat.size < 8) {
              fs.unlinkSync(files[key].dest)
              delete files[key]
            }
          }
          resolve({ fields, files, tmpDir })
        })
        .catch((error) => {
          fs.rmSync(tmpDir, { recursive: true, force: true })
          reject(error)
        })
    })
    req.pipe(bb)
  })
}

function buildFields(fields) {
  const name = (fields.name || "").trim()
  const slug = (fields.slug || "").trim().toLowerCase()
  const description = (fields.description || "").trim()
  const date = (fields.date || "").trim()
  const location = (fields.location || "").trim()
  const category = (fields.category || "").trim()
  const lat = Number(fields.lat)
  const lng = Number(fields.lng)
  if (!name || !slugOk(slug) || !description || !location) {
    throw new Error("faltan nombre, slug, descripcion o lugar")
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("fecha invalida")
  if (!CATEGORIES.has(category)) throw new Error("categoria invalida")
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error("latitud invalida")
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) throw new Error("longitud invalida")

  const tags = String(fields.tags || "")
    .split(/[,#]/)
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12)

  const sound = {
    name,
    slug,
    description,
    date,
    lat,
    lng,
    category,
    tags,
    location,
  }

  const nameEs = (fields.nameEs || "").trim()
  const descriptionEs = (fields.descriptionEs || "").trim()
  const locationEs = (fields.locationEs || "").trim()
  if (nameEs) sound.nameEs = nameEs
  if (descriptionEs) sound.descriptionEs = descriptionEs
  if (locationEs) sound.locationEs = locationEs

  const permalink = (fields.permalink || "").trim()
  const videoId = (fields.videoId || "").trim()
  if (permalink) {
    if (!/^https:\/\/soundcloud\.com\//.test(permalink)) {
      throw new Error("permalink debe ser una URL de SoundCloud")
    }
    sound.permalink = permalink
  }
  if (videoId) {
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) throw new Error("videoId invalido")
    sound.videoId = videoId
  }
  if (fields.approx === "true" || fields.approx === "1") sound.approx = true
  return sound
}

function placeFile(file, destRel) {
  const dest = path.join(ROOT, destRel.replace(/^\//, ""))
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(file.dest, dest)
  return `/${destRel.replace(/^\//, "").replace(/\\/g, "/")}`
}

async function handleCreate(req, res) {
  const { fields, files, tmpDir } = await parseMultipart(req)
  try {
    if (!files.audio || !files.artwork) throw new Error("faltan audio e imagen")
    const audioExt = extFrom(files.audio, AUDIO_EXT)
    const artExt = extFrom(files.artwork, IMAGE_EXT)
    if (!audioExt) throw new Error("audio debe ser mp3, ogg, wav o m4a")
    if (!artExt) throw new Error("imagen debe ser jpg, png o webp")

    const meta = buildFields(fields)
    const catalog = readCatalog()
    if (catalog.sounds.some((item) => item.id === meta.slug || item.slug === meta.slug)) {
      throw new Error("ese slug ya existe")
    }

    const sound = {
      id: meta.slug,
      ...meta,
      audioUrl: `/audio/${meta.slug}${audioExt}`,
      artworkUrl: `/artwork/${meta.slug}${artExt}`,
    }
    placeFile(files.audio, sound.audioUrl)
    placeFile(files.artwork, sound.artworkUrl)
    writeCatalog({ sounds: [...catalog.sounds, sound] })
    json(res, 201, { sound })
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

async function handleUpdate(req, res, id) {
  const { fields, files, tmpDir } = await parseMultipart(req)
  try {
    const catalog = readCatalog()
    const index = catalog.sounds.findIndex((item) => item.id === id || item.slug === id)
    if (index < 0) throw new Error("sonido no encontrado")
    const current = catalog.sounds[index]
    const meta = buildFields({ ...fields, slug: fields.slug || current.slug })

    // Keep id stable; slug may change only if unique
    if (meta.slug !== current.slug) {
      if (catalog.sounds.some((item, i) => i !== index && (item.id === meta.slug || item.slug === meta.slug))) {
        throw new Error("ese slug ya existe")
      }
    }

    const next = {
      ...current,
      ...meta,
      id: current.id,
      audioUrl: current.audioUrl,
      artworkUrl: current.artworkUrl,
      cardImage: current.cardImage,
    }

    // Clear optional fields when blank on edit
    if (!(fields.permalink || "").trim()) delete next.permalink
    if (!(fields.videoId || "").trim()) delete next.videoId
    if (!(fields.nameEs || "").trim()) delete next.nameEs
    if (!(fields.descriptionEs || "").trim()) delete next.descriptionEs
    if (!(fields.locationEs || "").trim()) delete next.locationEs
    if (!(fields.approx === "true" || fields.approx === "1")) delete next.approx

    if (files.audio) {
      const audioExt = extFrom(files.audio, AUDIO_EXT)
      if (!audioExt) throw new Error("audio debe ser mp3, ogg, wav o m4a")
      next.audioUrl = `/audio/${current.id}${audioExt}`
      placeFile(files.audio, next.audioUrl)
    }
    if (files.artwork) {
      const artExt = extFrom(files.artwork, IMAGE_EXT)
      if (!artExt) throw new Error("imagen debe ser jpg, png o webp")
      next.artworkUrl = `/artwork/${current.id}${artExt}`
      placeFile(files.artwork, next.artworkUrl)
    }

    catalog.sounds[index] = next
    writeCatalog(catalog)
    json(res, 200, { sound: next })
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost")
  if (!authorized(req)) {
    json(res, 401, { error: "unauthorized" })
    return
  }
  if (req.method === "GET" && url.pathname === "/api/admin/sounds") {
    try {
      json(res, 200, readCatalog())
    } catch {
      json(res, 500, { error: "catalogo ilegible" })
    }
    return
  }
  if (req.method === "POST" && url.pathname === "/api/admin/sounds") {
    handleCreate(req, res).catch((error) => {
      const message = error instanceof Error ? error.message : "rechazado"
      const code = message === "ese slug ya existe" ? 409 : 400
      if (!res.headersSent) json(res, code, { error: message })
    })
    return
  }
  const update = url.pathname.match(/^\/api\/admin\/sounds\/([^/]+)$/)
  if (req.method === "POST" && update) {
    // POST for updates keeps multipart simple behind nginx
    handleUpdate(req, res, decodeURIComponent(update[1])).catch((error) => {
      const message = error instanceof Error ? error.message : "rechazado"
      const code =
        message === "sonido no encontrado" ? 404 : message === "ese slug ya existe" ? 409 : 400
      if (!res.headersSent) json(res, code, { error: message })
    })
    return
  }
  json(res, 404, { error: "not found" })
})

server.listen(PORT, "0.0.0.0", () => {
  console.log(`admin-api listening on ${PORT}`)
})
