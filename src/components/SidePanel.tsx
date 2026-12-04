import { CATEGORIES } from "../categories"
import type { CategoryId, Sound } from "../types"

interface Props {
  open: boolean
  sounds: Sound[]
  enabled: CategoryId[]
  light?: boolean
  onToggle: (id: CategoryId) => void
  onClose: () => void
}

export function SidePanel({ open, sounds, enabled, light = false, onToggle, onClose }: Props) {
  const showingAll = enabled.length === 0

  return (
    <aside
      className={open ? "panel is-open" : "panel"}
      aria-hidden={!open}
      aria-label="About Sounds of the World"
    >
      <div className="panel-scroll">
        <div className="brand" aria-label="Sounds of the World">
          <img
            className="brand-title"
            src="/img/SoundsOfTheWorld-title.png"
            alt="Sounds of the World"
          />
          <img
            className="brand-circle"
            src="/img/SoundsOfTheWorld_circle.png"
            alt=""
            aria-hidden="true"
          />
        </div>
        <p className="lede">
          A map made to share the sonorous wealth of the planet. Street music,
          soundscapes, nature, prayers and poems, recorded close to home and
          far from it.
        </p>

        <div className="cat-head">
          <h2>Listen by place</h2>
          {showingAll ? (
            <p className="cat-note">Every recording is on the globe.</p>
          ) : (
            <p className="cat-note">
              {enabled.length === 1 ? "One layer" : `${enabled.length} layers`}{" "}
              lit. Turn them all off to see the whole archive.
            </p>
          )}
        </div>

        <ul className="cats">
          {CATEGORIES.map((category) => {
            const count = sounds.filter((sound) => sound.category === category.id).length
            const active = showingAll || enabled.includes(category.id)
            return (
              <li key={category.id}>
                <button
                  type="button"
                  className={active ? "cat is-on" : "cat"}
                  aria-pressed={active}
                  onClick={() => onToggle(category.id)}
                >
                  <span className="cat-dot" style={{ background: category.color }} />
                  <span className="cat-copy">
                    <span className="cat-label">
                      {category.label}
                      <em>{count}</em>
                    </span>
                    <span className="cat-blurb">{category.blurb}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="panel-foot">
        <div className="social">
          <a href="https://instagram.com/_soundsoftheworld_" target="_blank" rel="noreferrer">
            <img src="/img/ig.png" alt="" />
            Instagram
          </a>
          <a href="https://soundcloud.com/sounds_of_the_world" target="_blank" rel="noreferrer">
            <img src="/img/soundcloud.png" alt="" />
            SoundCloud
          </a>
        </div>
        <p>
          Field recordings by{" "}
          <a href="https://b1tdreamer.me" target="_blank" rel="noreferrer">
            b1tdreamer
          </a>
          . Shared under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
            CC BY-SA
          </a>
          .
        </p>
        <p>
          {light ? (
            <>
              Want the full motion?{" "}
              <a href={`/${window.location.hash}`} title="Full animated globe">
                Open the animated version
              </a>
              .
            </>
          ) : (
            <>
              Prefer a quieter page?{" "}
              <a href={`/light/${window.location.hash}`} title="Same archive, no animations">
                Open the light version
              </a>
              .
            </>
          )}
        </p>
        <button type="button" className="text-close" onClick={onClose}>
          Hide this panel
        </button>
      </footer>
    </aside>
  )
}
