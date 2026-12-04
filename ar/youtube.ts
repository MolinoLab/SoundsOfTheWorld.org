export interface YouTubePlayer {
  playVideo: () => void
  pauseVideo: () => void
  unMute: () => void
  setVolume: (volume: number) => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
}

interface YouTubeStateEvent {
  data: number
  target: YouTubePlayer
}

interface YouTubeNamespace {
  Player: new (
    elementId: string,
    options: {
      videoId: string
      width?: string
      height?: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (event: { target: YouTubePlayer }) => void
        onStateChange?: (event: YouTubeStateEvent) => void
      }
    },
  ) => YouTubePlayer
  PlayerState: { PLAYING: number; PAUSED: number }
}

declare global {
  interface Window {
    YT?: YouTubeNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const PLAYING = 1
const PAUSED = 2

export interface PostcardPlayer {
  ready: Promise<void>
  /** Call inside the Play tap so a later playVideo() can use sound. */
  prime: () => void
  play: () => void
  pause: () => void
}

export function createPostcardPlayer(videoId: string): PostcardPlayer {
  let player: YouTubePlayer | null = null
  let primed = false
  let wantPlay = false
  let step: "idle" | "wait-play" | "wait-pause" | "done" = "idle"
  let resolveReady: () => void = () => {}
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve
  })

  const finishPrime = () => {
    if (!player || step === "done") return
    step = "done"
    primed = true
    player.pauseVideo()
    player.setVolume(100)
    if (wantPlay) {
      player.unMute()
      player.playVideo()
    }
  }

  const onState = (state: number) => {
    if (!player || step === "idle" || step === "done") return
    const playing = state === (window.YT?.PlayerState.PLAYING ?? PLAYING)
    const paused = state === (window.YT?.PlayerState.PAUSED ?? PAUSED)
    if (step === "wait-play" && playing) {
      step = "wait-pause"
      player.pauseVideo()
      player.seekTo(0, true)
      return
    }
    if (step === "wait-pause" && playing) {
      player.pauseVideo()
      return
    }
    if (step === "wait-pause" && paused) finishPrime()
  }

  let mounted = false
  const mount = () => {
    if (mounted) return
    const YT = window.YT
    if (!YT?.Player) return
    mounted = true
    player = new YT.Player("yt-player", {
      videoId,
      width: "100%",
      height: "100%",
      playerVars: {
        autoplay: 0,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        controls: 1,
        fs: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event) => {
          player = event.target
          resolveReady()
        },
        onStateChange: (event) => onState(event.data),
      },
    })
  }

  if (window.YT?.Player) mount()
  else {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      mount()
    }
    if (window.YT?.Player) mount()
  }

  return {
    ready,
    prime() {
      if (!player || primed || step !== "idle") return
      step = "wait-play"
      wantPlay = false
      player.setVolume(0)
      player.unMute()
      player.playVideo()
      window.setTimeout(() => {
        if (step !== "done") finishPrime()
      }, 1200)
    },
    play() {
      wantPlay = true
      if (!player || !primed) return
      player.unMute()
      player.setVolume(100)
      player.playVideo()
    },
    pause() {
      wantPlay = false
      player?.pauseVideo()
    },
  }
}
