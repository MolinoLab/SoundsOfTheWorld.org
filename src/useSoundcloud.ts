import { useCallback, useEffect, useRef } from "react"

interface WidgetOptions {
  auto_play?: boolean
  callback?: () => void
}

interface SoundCloudWidget {
  load: (url: string, options?: WidgetOptions) => void
  play: () => void
  pause: () => void
  bind: (event: string, listener: () => void) => void
  unbind: (event: string) => void
}

interface SoundCloudApi {
  Widget: {
    (iframe: HTMLIFrameElement): SoundCloudWidget
    Events: {
      READY: string
      PLAY: string
      PAUSE: string
      FINISH: string
    }
  }
}

declare global {
  interface Window {
    SC?: SoundCloudApi
  }
}

let scriptPromise: Promise<void> | null = null

function loadApi(): Promise<void> {
  if (window.SC) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script")
      script.src = "https://w.soundcloud.com/player/api.js"
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error("SoundCloud widget failed to load"))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

function playerSrc(audioId: number, autoplay: boolean): string {
  const params = new URLSearchParams({
    url: `https://api.soundcloud.com/tracks/${audioId}`,
    color: "#f6b100",
    auto_play: autoplay ? "true" : "false",
    hide_related: "true",
    show_comments: "false",
    show_user: "true",
    show_reposts: "false",
    show_teaser: "false",
    visual: "false",
    show_artwork: "true",
  })
  return `https://w.soundcloud.com/player/?${params.toString()}`
}

/**
 * One SoundCloud widget for the life of the page, so a user gesture
 * unlocks audio and later tracks can keep playing when one finishes.
 */
export function useSoundcloud(onFinish: () => void) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const widgetRef = useRef<SoundCloudWidget | null>(null)
  const loadedId = useRef<number | null>(null)
  const ignoreFinishUntil = useRef(0)
  const onFinishRef = useRef(onFinish)
  const bound = useRef(false)

  useEffect(() => {
    onFinishRef.current = onFinish
  }, [onFinish])

  const attach = useCallback(() => {
    const iframe = iframeRef.current
    const api = window.SC
    if (!iframe || !api || bound.current) return
    const widget = api.Widget(iframe)
    widgetRef.current = widget
    widget.bind(api.Widget.Events.READY, () => {
      if (bound.current) return
      bound.current = true
      widget.bind(api.Widget.Events.FINISH, () => {
        if (Date.now() < ignoreFinishUntil.current) return
        onFinishRef.current()
      })
    })
  }, [])

  const load = useCallback(
    (audioId: number, autoplay: boolean) => {
      ignoreFinishUntil.current = Date.now() + 1200
      loadedId.current = audioId
      const widget = widgetRef.current
      if (widget && bound.current) {
        widget.load(`https://api.soundcloud.com/tracks/${audioId}`, {
          auto_play: autoplay,
          callback: () => {
            if (autoplay) widget.play()
          },
        })
        return
      }
      const iframe = iframeRef.current
      if (!iframe) return
      iframe.src = playerSrc(audioId, autoplay)
      void loadApi().then(attach)
    },
    [attach],
  )

  const play = useCallback(
    (audioId: number) => {
      const widget = widgetRef.current
      if (widget && bound.current && loadedId.current === audioId) {
        widget.play()
        return
      }
      load(audioId, true)
    },
    [load],
  )

  const pause = useCallback(() => {
    widgetRef.current?.pause()
  }, [])

  return { iframeRef, load, play, pause }
}
