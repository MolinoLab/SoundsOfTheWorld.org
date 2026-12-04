import type { RefObject } from "react"
import { categoryById } from "../categories"
import type { Sound } from "../types"
import { PlayModeButton } from "./PlayModeButton"

interface Props {
  sound: Sound | null
  wandering: boolean
  canWander: boolean
  onToggleWander: () => void
  iframeRef: RefObject<HTMLIFrameElement | null>
}

export function NowPlaying({
  sound,
  wandering,
  canWander,
  onToggleWander,
  iframeRef,
}: Props) {
  return (
    <section className="dock" aria-label="Now playing">
      {sound ? <Card sound={sound} /> : <Invite />}
      <div className={sound ? "player-clip" : "player-clip is-idle"}>
        <iframe
          ref={iframeRef}
          className="player"
          title={sound ? `SoundCloud player: ${sound.name}` : "SoundCloud player"}
          allow="autoplay"
          scrolling="no"
        />
      </div>
      <PlayModeButton
        wandering={wandering}
        disabled={!canWander}
        onToggle={onToggleWander}
      />
    </section>
  )
}

function Invite() {
  return (
    <div className="invite">
      <p className="kicker">Nineteen places</p>
      <h2>Touch a point on the planet.</h2>
      <p>Or press play and let the map choose the next recording when one ends.</p>
    </div>
  )
}

function Card({ sound }: { sound: Sound }) {
  const category = categoryById(sound.category)
  const when = formatDate(sound.date)
  return (
    <article className="now">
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
      <div className="now-copy">
        <p className="kicker" style={{ color: category.color }}>
          {category.label}
        </p>
        <h2>{sound.name}</h2>
        <p className="where">
          {sound.location}
          <span aria-hidden="true"> · </span>
          <time dateTime={sound.date}>{when}</time>
        </p>
        <p className="desc">{sound.description}</p>
        <ul className="tags">
          {sound.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
        <p className="links">
          {sound.permalink ? (
            <a href={sound.permalink} target="_blank" rel="noreferrer">
              On SoundCloud
            </a>
          ) : null}
          {sound.videoId ? (
            <a
              href={`https://www.youtube.com/watch?v=${sound.videoId}`}
              target="_blank"
              rel="noreferrer"
            >
              Film
            </a>
          ) : null}
        </p>
      </div>
    </article>
  )
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)
  if (!year || !month || !day) return iso
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}
