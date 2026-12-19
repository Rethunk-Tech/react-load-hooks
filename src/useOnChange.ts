import { type EffectCallback, useEffect, useRef } from 'react'

/** Runs the latest `fn` after mount and whenever `trigger` changes (`Object.is`). `trigger` need not be read inside `fn`. */
export function useOnChange<T>(trigger: T, fn: EffectCallback) {
  const latest = useRef(fn)
  useEffect(() => {
    latest.current = fn
  })
  // biome-ignore lint/correctness/useExhaustiveDependencies: trigger is the retrigger, not read inside
  useEffect(() => latest.current(), [trigger])
}
