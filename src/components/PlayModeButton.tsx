import { useLocale } from "../LocaleContext"

interface Props {
  wandering: boolean
  disabled: boolean
  onToggle: () => void
  onPrev: () => void
  onNext: () => void
}

export function PlayModeButton({
  wandering,
  disabled,
  onToggle,
  onPrev,
  onNext,
}: Props) {
  const { t } = useLocale()
  return (
    <div className="wander-row">
      <button
        type="button"
        className="wander-skip"
        onClick={onPrev}
        disabled={disabled}
        aria-label={t("prev")}
      >
        <PrevIcon />
      </button>
      <button
        type="button"
        className={wandering ? "wander is-on" : "wander"}
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={wandering}
      >
        <span className="wander-mark" aria-hidden="true">
          {wandering ? <PauseIcon /> : <PlayIcon />}
        </span>
        <span className="wander-copy">
          <strong>{wandering ? t("pause") : t("play")}</strong>
          <small>{wandering ? t("pauseHint") : t("playHint")}</small>
        </span>
      </button>
      <button
        type="button"
        className="wander-skip"
        onClick={onNext}
        disabled={disabled}
        aria-label={t("next")}
      >
        <NextIcon />
      </button>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18">
      <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18">
      <path d="M7 5h3.2v14H7V5zm6.8 0H17v14h-3.2V5z" fill="currentColor" />
    </svg>
  )
}

function PrevIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M15.5 5.5 8 12l7.5 6.5V5.5z" fill="currentColor" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M8.5 5.5 16 12l-7.5 6.5V5.5z" fill="currentColor" />
    </svg>
  )
}
