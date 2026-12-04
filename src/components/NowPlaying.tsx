import { useEffect, useState, type RefObject } from "react"
import { categoryById } from "../categories"
import type { Locale } from "../i18n"
import { useLocale } from "../LocaleContext"
import type { Sound } from "../types"
import type { PlayerProgress } from "../useAudioPlayer"
import { PlayModeButton } from "./PlayModeButton"

interface Props {
  sound: Sound | null
  wandering: boolean
  canWander: boolean
  onToggleWander: () => void
  onPrev: () => void
  onNext: () => void
  audioRef: RefObject<HTMLAudioElement | null>
  progress: PlayerProgress
  onSeek: (ratio: number) => void
}

export function NowPlaying({
  sound,
  wandering,
  canWander,
  onToggleWander,
  onPrev,
  onNext,
  audioRef,
  progress,
  onSeek,
}: Props) {
  const { t } = useLocale()
  return (
    <section className="dock" aria-label={t("nowPlaying")}>
      {sound ? <Card sound={sound} /> : <Invite />}
      <audio ref={audioRef} preload="metadata" />
      {sound ? <Scrubber progress={progress} onSeek={onSeek} /> : null}
      <PlayModeButton
        wandering={wandering}
        disabled={!canWander}
        onToggle={onToggleWander}
        onPrev={onPrev}
        onNext={onNext}
      />
    </section>
  )
}

function Scrubber({
  progress,
  onSeek,
}: {
  progress: PlayerProgress
  onSeek: (ratio: number) => void
}) {
  const { t } = useLocale()
  const ratio = progress.duration > 0 ? progress.current / progress.duration : 0
  return (
    <div className="scrubber">
      <span className="scrubber-time">{formatTime(progress.current)}</span>
      <button
        type="button"
        className="scrubber-track"
        aria-label={t("seek")}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          const next = (event.clientX - rect.left) / rect.width
          onSeek(next)
        }}
      >
        <span className="scrubber-fill" style={{ width: `${ratio * 100}%` }} />
      </button>
      <span className="scrubber-time">{formatTime(progress.duration)}</span>
    </div>
  )
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const whole = Math.floor(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return `${minutes}:${rest.toString().padStart(2, "0")}`
}

function Invite() {
  const { t } = useLocale()
  return (
    <div className="invite">
      <p className="kicker">{t("inviteKicker")}</p>
      <h2>{t("inviteTitle")}</h2>
      <p>{t("inviteBody")}</p>
    </div>
  )
}

function Card({ sound }: { sound: Sound }) {
  const { t, category, locale } = useLocale()
  const copy = category(sound.category)
  const tint = categoryById(sound.category).color
  const when = formatDate(sound.date, locale)
  const text = localized(sound, locale)
  const [expanded, setExpanded] = useState(() => Boolean(sound.videoId))
  const [filmReady, setFilmReady] = useState(false)

  useEffect(() => {
    setExpanded(Boolean(sound.videoId))
    setFilmReady(false)
    if (!sound.videoId) return
    // Keep the artwork cover until YouTube chrome has settled
    const timer = window.setTimeout(() => setFilmReady(true), 2200)
    return () => window.clearTimeout(timer)
  }, [sound.id, sound.videoId])

  const hasFilm = Boolean(sound.videoId)
  const className = [
    "now",
    hasFilm ? "has-film" : "",
    expanded ? "is-expanded" : "",
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <article className={className}>
      <div className="now-media">
        {sound.videoId ? (
          <>
            <iframe
              className="now-film"
              title={text.name}
              src={filmSrc(sound.videoId)}
              allow="autoplay; encrypted-media; picture-in-picture"
              loading="eager"
              tabIndex={-1}
            />
            <img
              className={filmReady ? "film-cover is-gone" : "film-cover"}
              src={sound.artworkUrl}
              alt=""
              aria-hidden="true"
            />
            <button
              type="button"
              className="film-expand"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
            >
              {expanded ? t("shrinkFilm") : t("expandFilm")}
            </button>
          </>
        ) : (
          <img
            src={sound.artworkUrl}
            alt=""
            onError={(event) => {
              const img = event.currentTarget
              if (sound.cardImage && img.src.endsWith(sound.artworkUrl)) {
                img.src = sound.cardImage
              }
            }}
          />
        )}
      </div>
      <div className="now-copy">
        <p className="kicker" style={{ color: tint }}>
          {copy.label}
        </p>
        <h2>{text.name}</h2>
        <p className="where">
          {text.location}
          <span aria-hidden="true"> · </span>
          <time dateTime={sound.date}>{when}</time>
        </p>
        <p className="desc">{text.description}</p>
        <ul className="tags">
          {sound.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
        <p className="links">
          {sound.permalink ? (
            <a href={sound.permalink} target="_blank" rel="noreferrer">
              {t("onSoundCloud")}
            </a>
          ) : null}
          {sound.videoId ? (
            <a
              href={`https://www.youtube.com/watch?v=${sound.videoId}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("film")}
            </a>
          ) : null}
        </p>
      </div>
    </article>
  )
}

function localized(sound: Sound, locale: Locale) {
  if (locale !== "es") {
    return {
      name: sound.name,
      description: sound.description,
      location: sound.location,
    }
  }
  return {
    name: sound.nameEs ?? sound.name,
    description: sound.descriptionEs ?? sound.description,
    location: sound.locationEs ?? sound.location,
  }
}

function filmSrc(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    controls: "0",
    disablekb: "1",
    fs: "0",
    iv_load_policy: "3",
    modestbranding: "1",
    playsinline: "1",
    rel: "0",
    showinfo: "0",
    loop: "1",
    playlist: videoId,
  })
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`
}

function formatDate(iso: string, locale: string): string {
  const [year, month, day] = iso.split("-").map(Number)
  if (!year || !month || !day) return iso
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
    locale === "es" ? "es-ES" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    },
  )
}
