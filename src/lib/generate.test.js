import { describe, expect, it } from 'vitest'
import { answerKey, pickQuestions } from './generate'

const pool = (...answers) => answers.map((answer) => ({ answer }))
const answers = (questions) => questions.map((q) => q.answer)

describe('answerKey', () => {
  it('ignores case, accents and outer spaces', () => {
    expect(answerKey(' Šibenik ')).toBe(answerKey('sibenik'))
  })
})

describe('pickQuestions', () => {
  it('spreads the picks from easiest to hardest and keeps the rest', () => {
    const { picked, spares } = pickQuestions(pool('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'), 5)
    expect(answers(picked)).toEqual(['a', 'c', 'e', 'g', 'i'])
    expect(answers(spares)).toEqual(['b', 'd', 'f', 'h'])
  })

  it('always picks the requested number when there are enough', () => {
    for (let n = 5; n <= 12; n++) {
      const letters = Array.from({ length: n }, (_, i) => `q${i}`)
      expect(pickQuestions(pool(...letters), 5).picked).toHaveLength(5)
    }
  })

  it('skips used and repeated answers', () => {
    const { picked, spares } = pickQuestions(pool('Rim', 'Pariz', 'pariz', 'Beč'), 5, ['rim'])
    expect(answers(picked)).toEqual(['Pariz', 'Beč'])
    expect(spares).toEqual([])
  })

  it('can pick a single replacement', () => {
    expect(answers(pickQuestions(pool('a', 'b'), 1).picked)).toEqual(['a'])
  })
})
