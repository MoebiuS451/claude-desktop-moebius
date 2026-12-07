import { expect, mock, test } from 'claude-code/testing'

// The latest change wins between /desktop-moebius and the settings dialog.
const run = async ($: any, on: any, was: string) => {
  mock.store(on, { tune: { word: 'text' }, seen: { word: was } })
  mock.clock(on)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.root', () => ({ value: 'C:/demo' }))
  on('command.register', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true } }))
  on('ui.log', () => ({ value: undefined }))
  await $.session.start({ source: 'startup', cwd: 'C:/demo' })
  return (await $.command.run({ command: 'desktop-moebius', args: '' })).text as string
}

test('a dialog value saved after the command takes over', { options: { word: 'time' } }, async ($, on) => {
  expect(await run($, on, 'context')).toContain('word: time')
})

test('the command holds while the dialog is unchanged', { options: { word: 'time' } }, async ($, on) => {
  expect(await run($, on, 'time')).toContain('word: text')
})
