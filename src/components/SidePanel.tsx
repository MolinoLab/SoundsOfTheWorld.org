import { CATEGORIES } from "../categories"
import { useLocale } from "../LocaleContext"
import type { CategoryId, Sound } from "../types"

interface Props {
  open: boolean
  sounds: Sound[]
  enabled: CategoryId[]
  light?: boolean
  onToggle: (id: CategoryId) => void
}

export function SidePanel({ open, sounds, enabled, light = false, onToggle }: Props) {
  const { t, category } = useLocale()
  const showingAll = enabled.length === 0

  return (
    <aside
      className={open ? "panel is-open" : "panel"}
      aria-hidden={!open}
      aria-label={t("about")}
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
        <p className="lede">{t("lede")}</p>

        <div className="cat-head">
          <h2>{t("listenByPlace")}</h2>
          {showingAll ? (
            <p className="cat-note">{t("everyRecording")}</p>
          ) : (
            <p className="cat-note">
              {enabled.length === 1
                ? t("oneLayer")
                : t("nLayers", { n: enabled.length })}
            </p>
          )}
        </div>

        <ul className="cats">
          {CATEGORIES.map((item) => {
            const count = sounds.filter((sound) => sound.category === item.id).length
            const active = showingAll || enabled.includes(item.id)
            const copy = category(item.id)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={active ? "cat is-on" : "cat"}
                  aria-pressed={active}
                  onClick={() => onToggle(item.id)}
                >
                  <span className="cat-dot" style={{ background: item.color }} />
                  <span className="cat-copy">
                    <span className="cat-label">
                      {copy.label}
                      <em>{count}</em>
                    </span>
                    <span className="cat-blurb">{copy.blurb}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="panel-foot">
        <div className="social">
          <a
            href="https://instagram.com/_soundsoftheworld_"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            title="Instagram"
          >
            <img src="/img/ig.png" alt="" />
          </a>
          <a
            href="https://soundcloud.com/sounds_of_the_world"
            target="_blank"
            rel="noreferrer"
            aria-label="SoundCloud"
            title="SoundCloud"
          >
            <img src="/img/soundcloud.png" alt="" />
          </a>
        </div>
        <p className="panel-credit">
          {creditParts(t)}
        </p>
        <p className="panel-mode">
          {light ? (
            <>
              {t("wantMotion")}{" "}
              <a href={`/${window.location.hash}`} title={t("openAnimated")}>
                {t("openAnimated")}
              </a>
              .
            </>
          ) : (
            <>
              {t("preferQuiet")}{" "}
              <a href={`/light/${window.location.hash}`} title={t("openLight")}>
                {t("openLight")}
              </a>
              .
            </>
          )}
        </p>
      </footer>
    </aside>
  )
}

function creditParts(translate: (key: string) => string) {
  const template = translate("credit")
  const author = (
    <a href="https://b1tdreamer.me" target="_blank" rel="noreferrer">
      b1tdreamer
    </a>
  )
  const license = (
    <a
      href="https://creativecommons.org/licenses/by-sa/4.0/"
      target="_blank"
      rel="noreferrer"
    >
      CC BY-SA
    </a>
  )
  const [beforeAuthor = "", afterAuthor = ""] = template.split("{author}")
  const [mid = "", afterLicense = ""] = afterAuthor.split("{license}")
  return (
    <>
      {beforeAuthor}
      {author}
      {mid}
      {license}
      {afterLicense}
    </>
  )
}
