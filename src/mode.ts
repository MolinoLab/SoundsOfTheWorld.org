/** Light mode: same archive UI, no motion (logo spin, camera tweens, auto-rotate, rings). */
export function isLightMode(): boolean {
  const path = window.location.pathname.replace(/\/+$/, "") || "/"
  return path === "/light"
}

export function modeBasePath(light: boolean): string {
  return light ? "/light/" : "/"
}
