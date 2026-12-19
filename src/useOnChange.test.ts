import { afterAll, expect, test } from 'bun:test'

const testing = await import('@testing-library/react')
const { useOnChange } = await import('./useOnChange.ts')

afterAll(() => {
  testing.cleanup()
})

test('runs on mount and on trigger change only, always the latest fn, with cleanup', () => {
  const log: string[] = []
  const view = testing.renderHook(
    ({ trigger, tag }) =>
      useOnChange(trigger, () => {
        log.push(`run ${tag}`)
        return () => {
          log.push(`clean ${tag}`)
        }
      }),
    { initialProps: { trigger: 1, tag: 'a' } },
  )
  expect(log).toEqual(['run a'])

  view.rerender({ trigger: 1, tag: 'b' })
  expect(log).toEqual(['run a'])

  view.rerender({ trigger: 2, tag: 'c' })
  expect(log).toEqual(['run a', 'clean a', 'run c'])
})
