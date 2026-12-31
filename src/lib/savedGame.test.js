import { afterEach, describe, expect, it, vi } from 'vitest'
import { gameKey, gameStatus } from './savedGame'

const save = (value) =>
  vi.stubGlobal('localStorage', { getItem: (key) => (key === gameKey(7) ? value : null) })
const game = (questionStates, score = 0) => JSON.stringify({ teams: [{ score }], questionStates })

afterEach(() => vi.unstubAllGlobals())

describe('gameStatus', () => {
  it('is new without a started game', () => {
    save(null)
    expect(gameStatus(7, 10)).toBe('new')
    save(game({}))
    expect(gameStatus(7, 10)).toBe('new')
    save('not json')
    expect(gameStatus(7, 10)).toBe('new')
  })
  it('is playing until every question was played', () => {
    save(game({ 1: 't1' }, 100))
    expect(gameStatus(7, 2)).toBe('playing')
    expect(gameStatus(7, 0)).toBe('playing')
    save(game({ 1: 't1', 2: 'wrong' }, 100))
    expect(gameStatus(7, 2)).toBe('finished')
  })
})
