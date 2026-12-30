export type Run = { text: string; color?: string; backgroundColor?: string }

export const WIDTH = 46
const HEIGHT = 10 // em pixels; cada linha do terminal mostra dois

const BACK = '#1f8a8c'
const BACK_LIT = '#5ff2ff'
const SIDE = '#35b8a6'
const SIDE_LIT = '#d8ffff'
const BELLY = '#ff8c42'
const FIN = '#7b4fd6'
const SPOT = '#ffd23f'
const EYE = '#ffffff'
const PUPIL = '#101820'
const SPARK = '#ffe600'
const SPARK_HOT = '#ffffff'

type Grid = (string | undefined)[][]

const HEAD = 4
const TAIL = 41

const paint = (phase: number, isLit: boolean): Grid => {
  const grid: Grid = Array.from({ length: HEIGHT }, () =>
    Array<string | undefined>(WIDTH).fill(undefined),
  )
  const put = (x: number, y: number, color: string) => {
    const row = grid[y]
    if (row && x >= 0 && x < WIDTH) row[x] = color
  }

  for (let x = HEAD; x <= TAIL; x += 1) {
    const along = (x - HEAD) / (TAIL - HEAD)
    // A cabeça fica quase parada; a onda cresce em direção à cauda.
    const sway = Math.min(1, along * 3) * 2
    const middle = 4 + sway * Math.sin((x - HEAD) * 0.36 - phase)
    const thick = x === HEAD ? 2 : along < 0.22 ? 4 : along < 0.6 ? 3 : along < 0.88 ? 2 : 1
    const top = Math.round(middle - thick / 2)

    for (let i = 0; i < thick; i += 1) {
      const isBelly = i === thick - 1 && along < 0.6
      const back = isLit ? BACK_LIT : BACK
      const side = isLit ? SIDE_LIT : SIDE
      put(x, top + i, isBelly ? BELLY : i === 0 ? back : side)
    }
    if (along > 0.25 && along < 0.6 && x % 5 === 0) put(x, top + 1, SPOT)
    if (along > 0.3 && along < 0.95) put(x, top + thick, FIN)
    if (x === HEAD + 2) put(x, top + 1, EYE)
    if (x === HEAD + 3) put(x, top + 1, PUPIL)
  }

  return grid
}

// Raios em zigue-zague, só onde não há peixe.
const zap = (grid: Grid, tick: number) => {
  for (let n = 0; n < 7; n += 1) {
    let x = (n * 7 + tick * 5) % WIDTH
    const isUp = (n + tick) % 2 === 0
    for (let i = 0; i < 3; i += 1) {
      const row = grid[isUp ? i : HEIGHT - 1 - i]
      if (row && row[x] === undefined) row[x] = i === 1 ? SPARK_HOT : SPARK
      x = (x + (i % 2 === 0 ? 1 : WIDTH - 1)) % WIDTH
    }
  }
}

/** Quadros de um ciclo completo do nado. */
export const SWIM_FRAMES = 16

/** O desenho em linhas de terminal; `charge` 0 é o nado tranquilo. */
export const eel = (charge: number, tick = 0): Run[][] => {
  const grid = paint((tick * 2 * Math.PI) / SWIM_FRAMES - charge * 0.7, charge % 2 === 1)
  if (charge > 0) zap(grid, charge)

  const lines: Run[][] = []
  for (let y = 0; y < HEIGHT; y += 2) {
    const line: Run[] = []
    for (let x = 0; x < WIDTH; x += 1) {
      const up = grid[y]?.[x]
      const down = grid[y + 1]?.[x]
      const cell: Run =
        up && down
          ? { text: '▀', color: up, backgroundColor: down }
          : up
            ? { text: '▀', color: up }
            : down
              ? { text: '▄', color: down }
              : { text: ' ' }
      const last = line[line.length - 1]
      if (
        last && last.text[0] === cell.text &&
        last.color === cell.color && last.backgroundColor === cell.backgroundColor
      ) last.text += cell.text
      else line.push(cell)
    }
    lines.push(line)
  }

  return lines
}
