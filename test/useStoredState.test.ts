import { afterEach, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import * as fc from 'fast-check'
import { readStored, useStoredState, writeStored } from '../src/useStoredState.ts'

afterEach(() => {
  localStorage.clear()
})

function parseOrRaw(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

test('readStored never throws and matches parse-then-valid', async () => {
  await fc.assert(
    fc.property(fc.string(), fc.string(), fc.double(), (key, raw, fallback) => {
      localStorage.setItem(key, raw)
      const result = readStored(key, fallback, isFiniteNumber)
      const parsed = parseOrRaw(raw)
      expect(result).toBe(isFiniteNumber(parsed) ? parsed : fallback)
    }),
  )
})

test('writeStored then readStored round-trips JSON values', async () => {
  await fc.assert(
    // The test runtime's localStorage stand-in stores keys as object properties, so '__proto__' cannot round-trip there.
    fc.property(
      fc.string().filter((k) => k !== '__proto__'),
      fc.jsonValue(),
      (key, value) => {
        writeStored(key, value)
        const roundTripped = JSON.parse(JSON.stringify(value)) as unknown
        expect(readStored(key, null, (_v): _v is unknown => true)).toEqual(roundTripped)
      },
    ),
  )
})

test('writeStored never throws, with or without a component watching the key', async () => {
  const watcher = renderHook(() => useStoredState('watched', null, (_v): _v is unknown => true))
  try {
    await fc.assert(
      fc.property(fc.string(), fc.anything({ withBigInt: true }), (key, value) => {
        expect(() => {
          writeStored(key, value)
          act(() => {
            writeStored('watched', value)
          })
        }).not.toThrow()
      }),
    )
  } finally {
    watcher.unmount()
  }
})
