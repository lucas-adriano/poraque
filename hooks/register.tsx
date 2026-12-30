import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { eel, SWIM_FRAMES, WIDTH } from './art'

// Quadros de choque que ainda faltam; 0 é o poraquê em repouso.
const charge = atom({ plugin: 'poraque', key: 'charge' } as const, 0)
const isHidden = atom({ plugin: 'poraque', key: 'isHidden' } as const, false)

const tick = atom({ plugin: 'poraque', key: 'tick' } as const, 0)

const SWIM_MS = 200
const FRAMES = 16
const FRAME_MS = 150

export const register: Register = on => {
  let timer: { cancel: () => void } | undefined
  let swim: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    // Um reload no meio do choque para o timer, mas mantém o estado.
    await update($, charge, () => 0)
    swim?.cancel()
    swim = $.clock.every(SWIM_MS, async () => {
      // Escondido, ele não gasta redesenho.
      if (await read($, isHidden)) return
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

    if (ran.deny === undefined && ran.isError === true) {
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

    return ran
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    // Sem largura para o desenho inteiro, melhor não mostrar um peixe cortado.
    if (e.props.bodyColumns < WIDTH) return next(e)

    const left = await read($, charge)
    const { Box, Text } = $.ui.resolve(e)

    return (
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
    )
  })
}
