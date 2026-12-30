import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { eel, SWIM_FRAMES, WIDTH } from './art'
import { BOOST_TOTAL_MS, speedAt } from './motion'

// Quadros de choque que ainda faltam; 0 é o poraquê em repouso.
const charge = atom({ plugin: 'poraque', key: 'charge' } as const, 0)
const isHidden = atom({ plugin: 'poraque', key: 'isHidden' } as const, false)

const tick = atom({ plugin: 'poraque', key: 'tick' } as const, 0)

const SWIM_MS = 200
const BOOST_MS = 60
const FRAMES = 16
const FRAME_MS = 150

let boost: { cancel: () => void } | undefined
let speed = 1

// Arrancada: quadros mais frequentes, com o avanço medido pelo relógio.
const dash = async ($: EngineInterface) => {
  boost?.cancel()
  const from = speed
  const startedAt = await $.clock.now()
  let last = startedAt
  const mine = $.clock.every(BOOST_MS, async () => {
    const now = await $.clock.now()
    // Um clique mais novo já assumiu o nado.
    if (boost !== mine) return
    speed = speedAt(now - startedAt, from)
    const step = (speed * (now - last)) / SWIM_MS
    last = now
    if (now - startedAt >= BOOST_TOTAL_MS) {
      mine.cancel()
      boost = undefined
      speed = 1
    }
    await update($, tick, n => (n + step) % SWIM_FRAMES)
  })
  boost = mine
}

let timer: { cancel: () => void } | undefined

const hasFailed = (ran: { deny?: string; isError?: boolean }) =>
  ran.deny === undefined && ran.isError === true

const shock = async ($: EngineInterface) => {
  timer?.cancel()
  let left = FRAMES
  await update($, charge, () => left)
  const mine = $.clock.every(FRAME_MS, async () => {
    left -= 1
    if (left <= 0) mine.cancel()
    await update($, charge, () => Math.max(0, left))
  })
  timer = mine
}

export const register: Register = on => {
  let swim: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    // Um reload no meio do choque para o timer, mas mantém o estado.
    await update($, charge, () => 0)
    swim?.cancel()
    swim = $.clock.every(SWIM_MS, async () => {
      // Escondido, ele não gasta redesenho.
      if (boost || (await read($, isHidden))) return
      await update($, tick, n => (n + 1) % SWIM_FRAMES)
    })
    await $.command.register({
      name: 'poraque',
      description: 'Mostra ou esconde o poraquê',
    })

    return next(e)
  })

  on('command.run', { command: 'poraque' }, async $ => {
    const willHide = !(await read($, isHidden))
    await update($, isHidden, () => willHide)

    return { text: willHide ? 'O poraquê mergulhou.' : 'O poraquê voltou à tona.' }
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (hasFailed(ran)) await shock($)

    return ran
  })

  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const ran = await next(e)
    if (hasFailed(ran)) await shock($)

    return ran
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    // Sem largura para o desenho inteiro, melhor não mostrar um peixe cortado.
    if (e.props.bodyColumns < WIDTH) return next(e)

    const left = await read($, charge)
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Button key="nadar" label="Poraquê" plain onPress={() => dash($)}>
        <Box mono flexDirection="column">
          {eel(left, await read($, tick)).map((line, row) => (
            <Text wrap="truncate-end">
              {line.map(run => (
                <Text color={run.color} backgroundColor={run.backgroundColor}>
                  {run.text}
                </Text>
              ))}
              {left > 0 && row === 2 && (
                <Text bold color="#ffe600">
                  {'  BZZZT! O comando falhou.'}
                </Text>
              )}
            </Text>
          ))}
        </Box>
      </Button>
    )
  })
}
