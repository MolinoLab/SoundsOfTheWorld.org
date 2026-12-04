export interface ImageTargetData {
  imagePath: string
  name: string
  type: string
  resources?: { luminanceImage?: string }
}

interface XrController {
  configure: (options: {
    disableWorldTracking?: boolean
    imageTargetData?: ImageTargetData[]
  }) => void
  pipelineModule: () => unknown
}

export interface Xr8 {
  addCameraPipelineModules: (modules: unknown[]) => void
  run: (options: { canvas: HTMLCanvasElement; allowedDevices?: unknown }) => void
  GlTextureRenderer: { pipelineModule: () => unknown }
  Threejs: { pipelineModule: () => unknown }
  XrController: XrController
  XrConfig?: { device: () => { ANY: unknown } }
}

interface XrExtras {
  FullWindowCanvas: { pipelineModule: () => unknown }
  Loading: { pipelineModule: () => unknown }
  RuntimeError: { pipelineModule: () => unknown }
}

declare global {
  interface Window {
    XR8?: Xr8
    XRExtras?: XrExtras
  }
}

export function whenXr8(): Promise<Xr8> {
  if (window.XR8) return Promise.resolve(window.XR8)
  return new Promise((resolve) => {
    window.addEventListener(
      "xrloaded",
      () => {
        if (window.XR8) resolve(window.XR8)
      },
      { once: true },
    )
  })
}

export async function loadImageTarget(name: string): Promise<ImageTargetData> {
  const response = await fetch(`/ar-targets/${name}/${name}.json`)
  if (!response.ok) throw new Error("target")
  const data = (await response.json()) as ImageTargetData
  const luminance = data.resources?.luminanceImage
  if (luminance) data.imagePath = `/ar-targets/${name}/${luminance}`
  return data
}

export function startTracking(options: {
  xr: Xr8
  canvas: HTMLCanvasElement
  target: ImageTargetData
  onFound: () => void
  onUpdated: () => void
  onLost: () => void
}) {
  const extras = window.XRExtras
  if (!extras) throw new Error("xrextras")

  const { xr, canvas, target } = options
  xr.XrController.configure({
    disableWorldTracking: true,
    imageTargetData: [target],
  })

  const forward =
    (handler: () => void) =>
    ({ detail }: { detail?: { name?: string } }) => {
      if (detail?.name && detail.name !== target.name) return
      handler()
    }

  xr.addCameraPipelineModules([
    xr.GlTextureRenderer.pipelineModule(),
    xr.Threejs.pipelineModule(),
    xr.XrController.pipelineModule(),
    extras.FullWindowCanvas.pipelineModule(),
    extras.Loading.pipelineModule(),
    extras.RuntimeError.pipelineModule(),
    {
      name: "postcard-events",
      listeners: [
        { event: "reality.imagefound", process: forward(options.onFound) },
        { event: "reality.imageupdated", process: forward(options.onUpdated) },
        { event: "reality.imagelost", process: forward(options.onLost) },
      ],
    },
  ])

  let allowedDevices: unknown
  try {
    allowedDevices = xr.XrConfig?.device().ANY
  } catch {
    allowedDevices = undefined
  }

  xr.run(allowedDevices === undefined ? { canvas } : { canvas, allowedDevices })
}
