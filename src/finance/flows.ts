import { flows } from '../data/markets'

export function cityFlows(city: number, kind = -1, peer = -1) {
  const rows = flows.filter(
    (f) =>
      (kind === -1 || f.type === kind) &&
      (f.from === city || f.to === city) &&
      (peer === -1 || f.from === peer || f.to === peer),
  )
  let inbound = 0,
    outbound = 0
  const partners = new Map<number, number>()
  for (const f of rows) {
    const incoming = f.to === city
    if (incoming) inbound += f.value
    else outbound += f.value
    const other = incoming ? f.from : f.to
    partners.set(other, (partners.get(other) ?? 0) + f.value)
  }
  const gross = inbound + outbound,
    net = inbound - outbound
  const [largest, size] = [...partners].sort((a, b) => b[1] - a[1])[0] ?? [-1, 0]
  return {
    rows,
    inbound,
    outbound,
    gross,
    net,
    largest,
    concentration: gross ? size / gross : 0,
    imbalance: gross ? net / gross : 0,
  }
}
