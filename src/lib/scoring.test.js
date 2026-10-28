import { describe, it, expect } from 'vitest'
import { applyMark, formatClock, getWinner, isGameOver, questionPoints } from './scoring'
import { safeRedirect } from './redirect'

describe('questionPoints', () => {
  it('is position times 100', () => {
    expect(questionPoints(1)).toBe(100)
    expect(questionPoints(5)).toBe(500)
  })
  it('doubles with the 2× power-up', () => {
    expect(questionPoints(3, true)).toBe(600)
  })
})

describe('applyMark', () => {
  const start = { t1: 100, t2: 200 }
  it('adds points to the answering team only', () => {
    expect(applyMark(start, 't1', 300)).toEqual({ t1: 400, t2: 200 })
    expect(applyMark(start, 't2', 300)).toEqual({ t1: 100, t2: 500 })
  })
  it('leaves scores alone on a wrong answer', () => {
    expect(applyMark(start, 'wrong', 300)).toEqual(start)
  })
  it('does not mutate its input', () => {
    applyMark(start, 't1', 300)
    expect(start).toEqual({ t1: 100, t2: 200 })
  })
})

describe('getWinner', () => {
  it('picks the higher score or a tie', () => {
    expect(getWinner({ t1: 500, t2: 100 })).toBe('t1')
    expect(getWinner({ t1: 0, t2: 100 })).toBe('t2')
    expect(getWinner({ t1: 200, t2: 200 })).toBe('tie')
  })
})

describe('isGameOver', () => {
  const qs = [{ id: 1 }, { id: 2 }]
  it('is false until every question has a result', () => {
    expect(isGameOver(qs, { 1: 't1' })).toBe(false)
    expect(isGameOver(qs, { 1: 't1', 2: 'wrong' })).toBe(true)
  })
  it('is false for an empty board', () => {
    expect(isGameOver([], {})).toBe(false)
  })
})

describe('formatClock', () => {
  it('formats seconds and clamps at zero', () => {
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(-3)).toBe('0:00')
  })
})

describe('safeRedirect', () => {
  it('allows in-app paths', () => {
    expect(safeRedirect('/builder/3?x=1')).toBe('/builder/3?x=1')
  })
  it('rejects external and malformed targets', () => {
    expect(safeRedirect('https://evil.example')).toBe('/admin')
    expect(safeRedirect('//evil.example')).toBe('/admin')
    expect(safeRedirect(undefined)).toBe('/admin')
    expect(safeRedirect(['/a'])).toBe('/admin')
  })
})
