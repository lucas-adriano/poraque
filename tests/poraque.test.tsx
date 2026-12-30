import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'poraque',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10,
    bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const

test('solta faíscas só quando o Bash falha, e depois para', async ($, on) => {
  const clock = mock.clock(on)
  let fails = false
  on('tool.call', () =>
    fails ? { result: 'erro', isError: true } : { result: {} } as any)

  const ui = await $.ui.mount(BAND)
  const bzzt = () => ui.find({ type: 'Text', text: /BZZZT/ })
  expect(await ui.find({ type: 'Text', text: /[▀▄]/ })).toBeDefined()

  await $.tool.call({ tool: 'Bash', command: 'true' })
  expect(await bzzt()).toBe(undefined)

  fails = true
  await $.tool.call({ tool: 'Bash', command: 'false' })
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
