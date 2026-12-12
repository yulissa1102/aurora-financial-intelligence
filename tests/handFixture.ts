// Synthetic screen-space joints, no recorded hand data.
export function fixture(pose: string, x = 0.5, y = 0.5, aspect = 4 / 3) {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }))
  const set = (i: number, a: number, b: number) => (points[i] = { x: a, y: b })
  set(0, 0, 0.12)
  set(1, -0.036, 0.068)
  set(2, -0.067, 0.022)
  set(3, -0.06, 0.009)
  set(4, -0.02, 0.002)
  const n = { palm: 4, thumb: 0, fist: 0, victory: 2, index: 1, pinch: 1, joined: 2 }[pose] ?? 0
  for (let j = 0; j < 4; j++) {
    const i = 5 + j * 4
    const base = -0.06 + 0.04 * j
    set(i, base, -0.03)
    set(i + 1, base, -0.083)
    set(i + 2, base, j < n ? -0.125 : -0.054)
    set(
      i + 3,
      base + (n === 2 && pose !== 'joined' ? (j === 0 ? -0.024 : j === 1 ? 0.028 : 0) : 0),
      j < n ? -0.16 : -0.013,
    )
  }
  if (pose === 'thumb') {
    set(3, -0.078, -0.086)
    set(4, -0.086, -0.166)
  }
  if (pose === 'pinch') {
    set(4, -0.056, -0.16)
  }
  return points.map((p) => ({ x: x + p.x / aspect, y: y + p.y }))
}
