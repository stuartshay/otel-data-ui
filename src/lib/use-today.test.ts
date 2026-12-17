import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useToday } from './use-today'

afterEach(() => {
  vi.useRealTimers()
})

it('keeps a stable date until local midnight and schedules the next day', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
  const { result, rerender, unmount } = renderHook(useToday)
  const initial = result.current
  act(() => {
    vi.advanceTimersByTime(999)
  })
  rerender()
  expect(result.current).toBe(initial)
  act(() => {
    vi.advanceTimersByTime(1)
  })
  expect(result.current).toEqual(new Date(2027, 0, 1))
  act(() => {
    vi.advanceTimersByTime(86_400_000)
  })
  expect(result.current).toEqual(new Date(2027, 0, 2))
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
