import { expect, mock, test } from 'claude-code/testing'
import { speedAt } from '../hooks/motion'

const BAND = {
  plugin: 'poraque',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10,
    bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const

for (const tool of ['Bash', 'PowerShell'] as const) test(`solta faíscas só quando ${tool} falha, e depois para`, async ($, on) => {
  const clock = mock.clock(on)
  let fails = false
  on('tool.call', () =>
    fails ? { result: 'erro', isError: true } : { result: {} } as any)

  const ui = await $.ui.mount(BAND)
  const bzzt = () => ui.find({ type: 'Text', text: /BZZZT/ })
  expect(await ui.find({ type: 'Text', text: /[▀▄]/ })).toBeDefined()

  await $.tool.call({ tool, command: 'true' })
  expect(await bzzt()).toBe(undefined)

  fails = true
  await $.tool.call({ tool, command: 'false' })
  expect(await bzzt()).toBeDefined()

  await clock.advance(5000)
  expect(await bzzt()).toBe(undefined)
  await ui.unmount()
})

test('/poraque esconde o bicho', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  await $.command.run({ command: 'poraque', args: '' } as any)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: /[▀▄]/ })).toBe(undefined)
  await ui.unmount()
})

test('nada sozinho, e para quando escondido', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'poraque' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  let draws = 0
  on('state.set', ($, e, next) => {
    if (e.key === 'tick') draws += 1
    return next(e)
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(1000)
  expect(draws > 2).toBe(true)

  await $.command.run({ command: 'poraque', args: '' } as any)
  const before = draws
  await clock.advance(1000)
  expect(draws).toBe(before)
})

test('o clique acelera rápido e freia em curva logarítmica', async ($, on) => {
  const clock = mock.clock(on)
  let moved = 0
  let last = 0
  on('state.set', ($, e, next) => {
    if (e.key === 'tick') {
      const value = (e.value as any)?.value ?? e.value
      moved += (Number(value) - last + 16) % 16
      last = Number(value)
    }
    return next(e)
  })
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'nadar' })
  const span = async (ms: number) => {
    const before = moved
    for (let t = 0; t < ms; t += 60) await clock.advance(60)
    return moved - before
  }
  const first = await span(600)
  const second = await span(600)
  await span(2400)
  const late = await span(600)
  expect(first > second).toBe(true)
  expect(second > late).toBe(true)
  await span(2000)
  expect(await span(600)).toBe(0) // o nado normal só existe após session.start
  await ui.unmount()
})

test('curva de velocidade', async () => {
  expect(speedAt(0)).toBe(1)
  expect(speedAt(250)).toBe(6)
  expect(speedAt(10000)).toBe(1)
  // A freada perde mais velocidade no começo do que no fim.
  expect(speedAt(250) - speedAt(1250) > speedAt(3250) - speedAt(4250)).toBe(true)
})
