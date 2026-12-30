/** Velocidade no pico do clique, em vezes o nado normal. */
const PEAK = 6
const ATTACK_MS = 250
const DECAY_MS = 4500
// Quanto maior, mais brusco o começo da freada e mais longo o fim suave.
const CURVE = 20

export const BOOST_TOTAL_MS = ATTACK_MS + DECAY_MS

/** A velocidade `ms` depois do clique, partindo de `from` (1 é o normal). */
export const speedAt = (ms: number, from = 1): number => {
  if (ms >= BOOST_TOTAL_MS) return 1
  if (ms < ATTACK_MS) return from + (PEAK - from) * (Math.max(0, ms) / ATTACK_MS)
  const t = (ms - ATTACK_MS) / DECAY_MS

  return PEAK - (PEAK - 1) * (Math.log(1 + CURVE * t) / Math.log(1 + CURVE))
}
