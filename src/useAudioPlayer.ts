import { useCallback, useEffect, useRef, useState, type RefObject } from "react"

export interface PlayerProgress {
  current: number
  duration: number
  playing: boolean
}

const idle: PlayerProgress = { current: 0, duration: 0, playing: false }

/**
 * One HTML audio element for the life of the page, so a user gesture
 * unlocks playback and later tracks can continue when one finishes.
 */
export function useAudioPlayer(onFinish: () => void) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const loadedUrl = useRef<string | null>(null)
  const onFinishRef = useRef(onFinish)
  const [progress, setProgress] = useState<PlayerProgress>(idle)

  useEffect(() => {
    onFinishRef.current = onFinish
  }, [onFinish])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const sync = () => {
      setProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
        playing: !audio.paused && !audio.ended,
      })
    }
    const ended = () => {
      sync()
      onFinishRef.current()
    }

    audio.addEventListener("timeupdate", sync)
    audio.addEventListener("loadedmetadata", sync)
    audio.addEventListener("durationchange", sync)
    audio.addEventListener("play", sync)
    audio.addEventListener("pause", sync)
    audio.addEventListener("ended", ended)
    return () => {
      audio.removeEventListener("timeupdate", sync)
      audio.removeEventListener("loadedmetadata", sync)
      audio.removeEventListener("durationchange", sync)
      audio.removeEventListener("play", sync)
      audio.removeEventListener("pause", sync)
      audio.removeEventListener("ended", ended)
    }
  }, [])

  const load = useCallback((url: string, autoplay: boolean) => {
    const audio = audioRef.current
    if (!audio) return
    if (loadedUrl.current !== url) {
      audio.src = url
      loadedUrl.current = url
      audio.load()
    }
    if (autoplay) void audio.play().catch(() => {})
  }, [])

  const play = useCallback(
    (url: string) => {
      const audio = audioRef.current
      if (audio && loadedUrl.current === url) {
        void audio.play().catch(() => {})
        return
      }
      load(url, true)
    },
    [load],
  )

  const pause = useCallback(() => {
    audioRef.current?.pause()
  }, [])

  const seek = useCallback((ratio: number) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return
    const next = Math.min(1, Math.max(0, ratio)) * audio.duration
    audio.currentTime = next
  }, [])

  return { audioRef, load, play, pause, seek, progress }
}

export type AudioRef = RefObject<HTMLAudioElement | null>
