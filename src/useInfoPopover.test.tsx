import { afterAll, afterEach, expect, jest, test } from 'bun:test'

const testing = await import('@testing-library/react')
const { useInfoPopover } = await import('./useInfoPopover.ts')

afterEach(() => {
  testing.cleanup()
  jest.useRealTimers()
})
afterAll(() => {
  testing.cleanup()
})

function Host({ picked }: { picked: string[] }) {
  const { anchor, touch, bind, surface } = useInfoPopover()
  return (
    <div>
      <button
        type="button"
        aria-label="row"
        data-testid="row"
        data-touch={touch}
        onClick={() => picked.push('row')}
        {...bind}
      />
      {anchor !== null && <div role="dialog" data-testid="pop" {...surface} />}
    </div>
  )
}

const mouse = { pointerType: 'mouse' }
const advance = (ms: number) => testing.act(() => jest.advanceTimersByTime(ms))
const open = () => testing.screen.queryByTestId('pop') !== null

test('a mouse opens it on hover intent, the popover holds it open, and leaving or Escape closes it', () => {
  jest.useFakeTimers()
  testing.render(<Host picked={[]} />)
  const row = testing.screen.getByTestId('row')

  testing.fireEvent.pointerEnter(row, mouse)
  advance(399)
  expect(open()).toBe(false)
  advance(1)
  expect(open()).toBe(true)

  testing.fireEvent.pointerLeave(row, mouse)
  testing.fireEvent.pointerEnter(testing.screen.getByTestId('pop'), mouse)
  advance(1000)
  expect(open()).toBe(true)

  testing.fireEvent.pointerLeave(testing.screen.getByTestId('pop'), mouse)
  advance(149)
  expect(open()).toBe(true)
  advance(1)
  expect(open()).toBe(false)

  testing.fireEvent.pointerEnter(row, mouse)
  advance(400)
  testing.fireEvent.keyDown(row, { key: 'Escape' })
  expect(open()).toBe(false)
})

for (const hoverNone of [true, false]) {
  test(`a long press opens it and it outlives the lift and the row's blur (hover: none is ${hoverNone})`, () => {
    jest.useFakeTimers()
    const real = globalThis.matchMedia
    globalThis.matchMedia = ((query: string) => ({
      matches: hoverNone && query === '(hover: none)',
    })) as typeof matchMedia
    try {
      const picked: string[] = []
      testing.render(<Host picked={picked} />)
      const row = testing.screen.getByTestId('row')
      const at = (clientX: number) => ({ touches: [{ clientX, clientY: 0 }] })

      testing.fireEvent.pointerEnter(row, { pointerType: 'touch' })
      testing.fireEvent.touchStart(row, at(0))
      testing.fireEvent.touchMove(row, at(20))
      advance(500)
      expect(open()).toBe(false)

      testing.fireEvent.touchStart(row, at(0))
      advance(500)
      expect(open()).toBe(true)
      expect(row.dataset.touch).toBe('true')
      // false: the default was prevented, so no click follows
      expect(testing.fireEvent.touchEnd(row)).toBe(false)
      testing.fireEvent.pointerLeave(row, { pointerType: 'touch' })
      testing.fireEvent.blur(row)
      advance(1000)
      expect(open()).toBe(true)

      // a click with no press of its own, as from a mouse on a hybrid
      testing.fireEvent.click(row)
      expect(picked).toEqual(['row'])
    } finally {
      globalThis.matchMedia = real
    }
  })
}

test('moving from the popover back to its row keeps it open', () => {
  jest.useFakeTimers()
  testing.render(<Host picked={[]} />)
  const row = testing.screen.getByTestId('row')
  testing.fireEvent.pointerEnter(row, mouse)
  advance(400)
  testing.fireEvent.pointerLeave(row, mouse)
  const pop = testing.screen.getByTestId('pop')
  testing.fireEvent.pointerEnter(pop, mouse)
  // A browser sends every pointer event of a move before its mouse events.
  testing.fireEvent.pointerLeave(pop, mouse)
  testing.fireEvent.pointerEnter(row, mouse)
  testing.fireEvent.mouseLeave(pop)
  advance(1000)
  expect(open()).toBe(true)
})

test('the context menu is held back for a finger, not for a mouse', () => {
  testing.render(<Host picked={[]} />)
  const row = testing.screen.getByTestId('row')
  const menu = (pointerType: string) =>
    testing.fireEvent(
      row,
      new PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType }),
    )

  expect(menu('touch')).toBe(false)
  expect(menu('mouse')).toBe(true)
})
