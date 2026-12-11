import { expect, test } from 'bun:test'
import { render, waitFor } from '@testing-library/react'
import { type Load, useLoaded } from '../src/index.ts'

const settled = (data: unknown, loading: boolean, error: unknown = null) => ({
  data,
  loading,
  error,
})
type Snapshot = ReturnType<typeof settled>

function Probe({ which, load, seen }: { which: string; load: Load<string>; seen: Snapshot[] }) {
  const { data, loading, error } = useLoaded(load, [which], 'INITIAL', () => undefined)
  seen.push(settled(data, loading, error))
  return null
}

test('the first render after deps change answers for the new key, not the previous one', async () => {
  const seen: Snapshot[] = []
  const load: Load<string> = () => Promise.resolve('data')
  const { rerender } = render(<Probe which="a" load={load} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('data', false)))

  seen.length = 0
  rerender(<Probe which="b" load={load} seen={seen} />)
  expect(seen[0]).toEqual(settled('INITIAL', true))
})

test('the first render after deps change hides the previous key error', async () => {
  const seen: Snapshot[] = []
  const failing: Load<string> = () => Promise.reject(new Error('a failed'))
  const { rerender } = render(<Probe which="a" load={failing} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('INITIAL', false, new Error('a failed'))))

  seen.length = 0
  rerender(<Probe which="b" load={() => Promise.resolve('data')} seen={seen} />)
  expect(seen[0]).toEqual(settled('INITIAL', true))
})

function ModeProbe({
  load,
  which,
  heard,
  seen,
}: {
  load: Load<string> | null
  which: string
  heard: string[]
  seen: Snapshot[]
}) {
  const { data, loading, error } = useLoaded(load, [which], 'INITIAL', {
    keepAcrossKeys: true,
    keepWhenIdle: true,
    onValue: (value) => heard.push(value),
    errorValue: () => 'OFFLINE',
  })
  seen.push(settled(data, loading, error))
  return null
}

test('opt-in modes keep data while idle, hear each value, and replace data on failure', async () => {
  const seen: Snapshot[] = []
  const heard: string[] = []
  const ok: Load<string> = () => Promise.resolve('data')
  const { rerender } = render(<ModeProbe load={ok} which="a" heard={heard} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('data', false)))
  expect(heard).toEqual(['data'])

  seen.length = 0
  rerender(<ModeProbe load={null} which="b" heard={heard} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('data', false)))
  expect(seen.every((s) => s.data === 'data')).toBe(true)

  const failure = new Error('down')
  rerender(<ModeProbe load={() => Promise.reject(failure)} which="c" heard={heard} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('OFFLINE', false, failure)))
  expect(heard).toEqual(['data'])
})

function KeyProbe(props: {
  id: number | undefined
  tick: number
  load: Load<string> | null
  seen: Snapshot[]
  errorValue?: (error: unknown) => string
}) {
  const { data, loading, error } = useLoaded(props.load, [props.id, props.tick], 'INITIAL', {
    keyOf: () => props.id,
    errorValue: props.errorValue,
  })
  props.seen.push(settled(data, loading, error))
  return null
}

test('keyOf keeps data through a refresh of the same key and never shows it under another', async () => {
  const seen: Snapshot[] = []
  const answer =
    (text: string): Load<string> =>
    () =>
      Promise.resolve(text)
  const { rerender } = render(<KeyProbe id={1} tick={0} load={answer('one')} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('one', false)))

  seen.length = 0
  rerender(<KeyProbe id={1} tick={1} load={answer('one again')} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('one again', false)))
  expect(seen.every((s) => s.data !== 'INITIAL')).toBe(true)

  // undefined is a key like any other, and the old answer is hidden from the first render under it.
  seen.length = 0
  rerender(<KeyProbe id={undefined} tick={1} load={answer('none')} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('none', false)))
  expect(seen.every((s) => s.data === 'INITIAL' || s.data === 'none')).toBe(true)
  expect(seen[0]?.data).toBe('INITIAL')
})

test('keyOf holds errorValue under the key whose load failed', async () => {
  const seen: Snapshot[] = []
  const failure = new Error('one failed')
  const failing: Load<string> = () => Promise.reject(failure)
  const failed = () => 'FAILED'
  const { rerender } = render(
    <KeyProbe id={1} tick={0} load={failing} seen={seen} errorValue={failed} />,
  )
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('FAILED', false, failure)))

  seen.length = 0
  rerender(<KeyProbe id={1} tick={1} load={failing} seen={seen} errorValue={failed} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('FAILED', false, failure)))
  expect(seen.every((s) => s.data === 'FAILED')).toBe(true)

  seen.length = 0
  rerender(
    <KeyProbe
      id={2}
      tick={1}
      load={() => Promise.resolve('two')}
      seen={seen}
      errorValue={failed}
    />,
  )
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('two', false)))
  expect(seen[0]).toEqual(settled('INITIAL', true))
})

test('keyOf with an idle load shows initial, then loads again under the same key', async () => {
  const seen: Snapshot[] = []
  const { rerender } = render(
    <KeyProbe id={1} tick={0} load={() => Promise.resolve('one')} seen={seen} />,
  )
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('one', false)))

  seen.length = 0
  rerender(<KeyProbe id={1} tick={0} load={null} seen={seen} />)
  expect(seen.length).toBeGreaterThan(0)
  expect(seen.every((s) => s.data === 'INITIAL' && !s.loading && s.error === null)).toBe(true)

  seen.length = 0
  rerender(<KeyProbe id={1} tick={0} load={() => Promise.resolve('one again')} seen={seen} />)
  await waitFor(() => expect(seen.at(-1)).toEqual(settled('one again', false)))
  expect(seen.every((s) => s.data === 'INITIAL' || s.data === 'one again')).toBe(true)
})
