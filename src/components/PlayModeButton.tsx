interface Props {
  wandering: boolean
  disabled: boolean
  onToggle: () => void
}

export function PlayModeButton({ wandering, disabled, onToggle }: Props) {
  return (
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
        <strong>{wandering ? "Pause" : "Play"}</strong>
        <small>
          {wandering
            ? "Stops when you say so. Otherwise the next place begins on its own."
            : "Start a walk through the sounds you have switched on."}
        </small>
      </span>
    </button>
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
