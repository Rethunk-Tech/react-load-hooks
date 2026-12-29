# Changelog

Notable changes to `react-load-hooks`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.11.0] - 2026-12-29

### Changed

- **Breaking:** `useInfoPopover().bind` always holds both the hover and the long-press handlers, with `onPointerEnter` and `onPointerLeave` in place of `onMouseEnter` and `onMouseLeave`. A caller that left `bind` off when `touch` was false to avoid a long press must now pick the hover and focus handlers from it. `touch` now changes with what last opened the popover. `surface` holds `onPointerEnter` and `onPointerLeave` in place of its mouse pair too.

### Fixed

- `useInfoPopover`: a long press opens the popover on a phone that reports `hover: hover`, and lifting the finger no longer closes it.

## [0.10.0] - 2026-12-19

### Added

- `useOnChange(trigger, fn)`: runs the latest `fn` after mount and whenever `trigger` changes, so a retrigger value needs no `biome-ignore`.

## [0.9.1] - 2026-12-15

### Changed

- Dependencies and CI pins updated; no API change.

## [0.9.0] - 2026-12-10

### Added

- `useLoaded` takes `keyOf: () => key`: `data` stays across new deps while the key is unchanged (a refresh never blanks it) and is `initial` whenever the value held landed for another key, so a caller no longer wraps its answer in `{ key, value }`.

### Fixed

- `writeStored` no longer throws for a value JSON cannot serialize (a BigInt, a cycle) while a component watches the key.

## [0.8.0] - 2026-11-27

### Added

- `usePopoverAnchor` returns `open(el)`, which anchors to any element (null closes).

## [0.7.0] - 2026-11-23

### Added

- `useLoaded` and `useDebouncedLoad` take `keepWhenIdle` (a null load keeps `data`), `onValue` (hears each answer that lands) and `errorValue` (a failed load sets `data` to its answer); `loader()` takes `keepWhenIdle`. `LoadedOptions` is generic over the value.
- `useInfoPopover()`: hover intent, a leave grace period, Escape, and long press on touch screens for a row's details popover. It returns `{ anchor, touch, close, bind, surface }` and renders nothing.
- `useNowValue(compute, everyMs)` ticks on its own period; the default stays one minute.
- `useDebouncedValue(value, ms, { immediate })` returns a value that `immediate` accepts at once, without waiting.

### Changed

- `useStoredState` keeps one value per key for the whole tab: every component on a key shows the same value and follows a write from any of them or from `writeStored`, and the first client render shows the stored value instead of the fallback. Server rendering and hydration still show the fallback. Writing `undefined` now shows the fallback, as a remount would.

## [0.6.0] - 2026-11-21

### Changed

- Breaking: `useWidth` now returns a `RefCallback<T>` instead of a `RefObject<T | null>`, so it can see an element that mounts later. If you read `.current` off that ref, keep your own ref and call both from one callback: `ref={(el) => { mine.current = el; widthRef(el) }}`.

### Added

- `loader()` returns `changed(deps, load)`, which says whether a set of deps would act (new deps, or the null switch, which resets even on unchanged deps).

### Fixed

- `useWidth` observes an element that mounts later, and `useSize` resets to 0 when the measured node unmounts.
- Load hooks reset on a deps change in the render that changes it, not one render late.
- `useLoaded` stores a function initial value as the value instead of calling it.
- `useDebouncedLoad` clears its error when a load starts.
- `loader`'s `run()` cancels a pending debounce, and `coalescer` runs the latest queued task.
- `useStoredState` reads storage after mount so SSR hydrates, and drops the key when you write `undefined`.
- `useNow` provides a server snapshot.
- `sameValue` keeps `NaN` distinct from `null`.
- `when` treats the Unix epoch as a zero time, counts calendar days for relative day labels, and returns an empty string for an invalid locale.

## [0.5.0] - 2026-11-08

### Added

- `useOnWindowFocus`, `useRestoreFocus` and `usePopoverAnchor`: run a callback on window focus, return focus when a surface closes, and hold the element a popover hangs from.

## [0.4.0] - 2026-11-08

### Added

- `useSize`: an element's client width and height, kept current before paint. `useWidth` is the same measurement for width only.

## [0.3.1] - 2026-11-07

### Fixed

- A load that throws synchronously settles through the sink instead of escaping the caller.

## [0.3.0] - 2026-11-02

### Added

- `useLoaded`, `useDebouncedLoad` and `loader` pass the load an `AbortSignal`, aborted when a later load, new deps or unmount supersedes it, so a `fetch` given the signal stops too. Existing loads without the parameter work unchanged. Exports the `Load` type.

## [0.2.0] - 2026-10-30

### Added

- `sameValue`, `keepUnchanged` and `keepFields`: keep the stored value when a fresh backend answer is equal.
- `clockWhen`, `absoluteWhen` and `relativeWhen` (with `WhenOptions`): `Intl` time labels.

## [0.1.1] - 2026-10-30

### Added

- `coalescer`: per key, one slow task running and at most one queued, so a result is never older than its ask.
- `useLoaded(..., { keepAcrossKeys })`: keep `data` across new deps until the new answer lands.

## [0.1.0] - 2026-10-30

### Added

- `useLoaded`, `useDebouncedLoad` and the React-free `loader`: loads where only the newest answer lands.
- `useStoredState`, `readStored`, `writeStored`: `localStorage` state under the caller's exact key.
- `useWidth`, `useDebouncedValue`, `useNowValue`, `useSecondValue`.

[Unreleased]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.9.0...HEAD
[0.9.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/Rethunk-Tech/react-load-hooks/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Rethunk-Tech/react-load-hooks/releases/tag/v0.1.0
