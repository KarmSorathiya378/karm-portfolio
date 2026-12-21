export const clamp = (n) => Math.min(1, Math.max(0, n))
export const mix = (a, b, t) => a + (b - a) * t
export const screenEntry = 0.485
export function smooth(t) {
  const n = clamp(t)
  return n * n * (3 - 2 * n)
}
export const smileProgress = (position) => smooth((position - 0.085) / 0.225)

// A continuous, reversible camera track shared by the live scene and offline poses.
export function pose(p) {
  const k = Math.min(3, Math.floor(p))
  const blend = smooth((p - k - 0.15) / 0.7)
  const track = (values) => mix(values[k], values[k + 1], blend)
  const approach = smooth((p - 0.04) / 0.37)
  const exit = smooth((p - 0.52) / 0.45)
  const dive = approach - exit
  return {
    furniture: 1 - smooth((p - 0.21) / 0.21) + smooth((p - 2.57) / 0.35) - smooth((p - 3.1) / 0.42),
    dive,
    yaw: p < 1 ? -0.445 * (1 - approach) + 0.85 * exit : track([0, 0.85, -0.35, 0.37, -0.58]),
    pitch: p < 1 ? 0.401 * (1 - approach) + 0.29 * exit : track([0, 0.29, 0.15, 0.403, 0.22]),
    roll: p < 1 ? -0.043 * (1 - approach) - 0.07 * exit : track([0, -0.07, -0.04, 0.036, -0.095]),
    apart: smooth((p - 0.51) / 0.46) - smooth((p - 1) / 0.32),
  }
}
