import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeToast, notify, notifyUndo, toast, undoToast } from './notify'

beforeEach(() => vi.useFakeTimers())
afterEach(async () => {
  await closeToast()
  vi.useRealTimers()
})

describe('notifyUndo', () => {
  const start = () => {
    const actions = { undo: vi.fn(), commit: vi.fn() }
    notifyUndo('Deleted.', actions)
    return actions
  }
  it('commits once when the time is up', () => {
    const { undo, commit } = start()
    expect(commit).not.toHaveBeenCalled()
    vi.advanceTimersByTime(20_000)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(undo).not.toHaveBeenCalled()
  })
  it('never commits after Undo', () => {
    const { undo, commit } = start()
    undoToast()
    vi.advanceTimersByTime(20_000)
    expect(undo).toHaveBeenCalledTimes(1)
    expect(commit).not.toHaveBeenCalled()
  })
  it('commits when another message takes its place', () => {
    const { commit } = start()
    notify('Saved.')
    expect(commit).toHaveBeenCalledTimes(1)
    expect(toast.value.message).toBe('Saved.')
  })
})
