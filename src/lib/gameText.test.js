import { describe, expect, it } from 'vitest'
import { GAME_TEXT, translateTeamName } from './gameText'

// Lists every key, including nested ones, with the type of its value.
const shape = (value) =>
  typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)]))
    : typeof value

describe('GAME_TEXT', () => {
  it('has the same texts in both languages', () => {
    expect(shape(GAME_TEXT.bs)).toEqual(shape(GAME_TEXT.en))
  })
})

describe('translateTeamName', () => {
  it('translates default names and keeps custom ones', () => {
    expect(translateTeamName('Blue Team', 't1', 'bs')).toBe('Plavi tim')
    expect(translateTeamName('Crveni tim', 't2', 'en')).toBe('Red Team')
    expect(translateTeamName('Lavovi', 't1', 'en')).toBe('Lavovi')
  })
})
