import { describe, expect, it } from 'vitest'
import {
  SURPRISES,
  firstLetters,
  formatClock,
  getWinners,
  isGameOver,
  nextTurn,
  placeSurprises,
  questionPoints,
  rankTeams,
  settle,
} from './scoring'
import { safeRedirect } from './redirect'

const teams = (...scores) => scores.map((score, i) => ({ id: `t${i + 1}`, score }))
const ids = (list) => list.map((team) => team.id)

describe('questionPoints', () => {
  it('is 100 points per position', () => {
    expect([1, 2, 3, 4, 5].map((p) => questionPoints(p))).toEqual([100, 200, 300, 400, 500])
  })
  it('doubles with the 2x power-up', () => {
    expect(questionPoints(3, { doubled: true })).toBe(600)
  })
})

describe('golden questions', () => {
  it('are worth triple, and six times with the 2x power-up', () => {
    expect(questionPoints(2, { golden: true })).toBe(600)
    expect(questionPoints(2, { golden: true, doubled: true })).toBe(1200)
  })
})

describe('placeSurprises', () => {
  const board = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    position: (i % 5) + 1,
    image: 'x.jpg',
  }))
  const count = (placed, kind) => Object.values(placed).filter((k) => k === kind).length

  it('hides 3 golden questions, 2 bombs and 3 blurry pictures up to 200 points', () => {
    for (let game = 0; game < 200; game++) {
      const placed = placeSurprises(board)
      expect([count(placed, 'gold'), count(placed, 'bomb'), count(placed, 'blur')]).toEqual([
        3, 2, 3,
      ])
      for (const q of board) if (placed[q.id] === 'blur') expect(q.position).toBeLessThanOrEqual(2)
    }
    expect(SURPRISES).toEqual({ blur: 3, gold: 3, bomb: 2 })
  })
  it('never blurs a question without a picture and copes with a small board', () => {
    const placed = placeSurprises([{ id: 1, position: 1, image: null }])
    expect(placed).toEqual({ 1: 'gold' })
  })
})

describe('settle', () => {
  const base = { points: 300, current: 't1' }
  it('scores a normal answer', () => {
    expect(settle({ ...base, correct: true })).toEqual({ changes: { t1: 300 }, owner: 't1' })
    expect(settle({ ...base, correct: false })).toEqual({ changes: {}, owner: 'wrong' })
  })
  it('gives both teams full points when they answer together', () => {
    const play = { ...base, mode: 'together', other: 't3' }
    expect(settle({ ...play, correct: true })).toEqual({
      changes: { t1: 300, t3: 300 },
      owner: 't1',
    })
    expect(settle({ ...play, correct: false }).changes).toEqual({})
  })
  it('gives a stolen question to the thief', () => {
    const play = { ...base, mode: 'steal', other: 't2' }
    expect(settle({ ...play, correct: true })).toEqual({ changes: { t2: 300 }, owner: 't2' })
    expect(settle({ ...play, correct: false })).toEqual({ changes: {}, owner: 'wrong' })
  })
  it('pays the team that passed the question on when the other one is wrong', () => {
    const play = { ...base, mode: 'pass', other: 't2' }
    expect(settle({ ...play, correct: true })).toEqual({ changes: { t2: 300 }, owner: 't2' })
    expect(settle({ ...play, correct: false })).toEqual({ changes: { t1: 300 }, owner: 't1' })
  })
  it('takes points from everyone who answered a bomb wrong', () => {
    const bomb = { ...base, bomb: true, correct: false }
    expect(settle(bomb)).toEqual({ changes: { t1: -300 }, owner: 'wrong' })
    expect(settle({ ...bomb, mode: 'together', other: 't2' }).changes).toEqual({
      t1: -300,
      t2: -300,
    })
    expect(settle({ ...bomb, mode: 'pass', other: 't2' }).changes).toEqual({ t1: 300, t2: -300 })
  })
})

describe('nextTurn', () => {
  it('goes through every team and starts again', () => {
    expect([0, 1, 2, 3].map((turn) => nextTurn(turn, 4))).toEqual([1, 2, 3, 0])
    expect(nextTurn(1, 2)).toBe(0)
  })
})

describe('getWinners', () => {
  it('returns the team with the highest score', () => {
    expect(ids(getWinners(teams(100, 700, 300)))).toEqual(['t2'])
  })
  it('returns every team in a tie', () => {
    expect(ids(getWinners(teams(500, 200, 500, 100)))).toEqual(['t1', 't3'])
  })
  it('works when all scores are negative', () => {
    expect(ids(getWinners(teams(-200, -100)))).toEqual(['t2'])
  })
})

describe('rankTeams', () => {
  it('sorts by score without changing the original list', () => {
    const list = teams(100, 300, 200)
    expect(ids(rankTeams(list))).toEqual(['t2', 't3', 't1'])
    expect(ids(list)).toEqual(['t1', 't2', 't3'])
  })
})

describe('firstLetters', () => {
  const plain = (answer) => firstLetters(answer).replace(/\s+/g, ' ')
  it('shows only the first letter or digit of each word', () => {
    expect(plain('Titanic')).toBe('T _ _ _ _ _ _')
    expect(plain(' Život  je 2 ')).toBe('Ž _ _ _ _ j _ 2')
  })
  it('keeps punctuation without revealing more letters', () => {
    expect(plain("McDonald's (USA)")).toBe("M _ _ _ _ _ _ _ ' _ ( U _ _ )")
  })
})

describe('isGameOver', () => {
  const questions = [{ id: 1 }, { id: 2 }]
  it('is false while a question is open or there are none', () => {
    expect(isGameOver(questions, { 1: 't1' })).toBe(false)
    expect(isGameOver([], {})).toBe(false)
  })
  it('is true when every question has a result', () => {
    expect(isGameOver(questions, { 1: 't1', 2: 'wrong' })).toBe(true)
  })
})

describe('formatClock', () => {
  it('formats seconds as m:ss and never goes below zero', () => {
    expect([90, 5, -3].map(formatClock)).toEqual(['1:30', '0:05', '0:00'])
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
