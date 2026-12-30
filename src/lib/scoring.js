export const MIN_TEAMS = 2
export const MAX_TEAMS = 4

// A golden question is worth three times as much; doubling it as well makes that six.
export function questionPoints(position, { doubled = false, golden = false } = {}) {
  return position * 100 * (doubled ? 2 : 1) * (golden ? 3 : 1)
}

// How many of each surprise are hidden on the board.
export const SURPRISES = { blur: 3, gold: 3, bomb: 2 }
const MAX_BLUR_POSITION = 2 // blurry pictures only on 100 and 200

// Hides the surprises on random questions, never two on the same one.
// Returns { questionId: 'blur' | 'gold' | 'bomb' }.
export function placeSurprises(questions, random = Math.random) {
  const free = [...questions]
  const placed = {}
  const place = (kind, fits) => {
    for (let n = 0; n < SURPRISES[kind]; n++) {
      const options = free.filter(fits)
      if (!options.length) return
      const pick = options[Math.floor(random() * options.length)]
      placed[pick.id] = kind
      free.splice(free.indexOf(pick), 1)
    }
  }
  // blur goes first, because it fits on the fewest questions
  place('blur', (q) => q.image && q.position <= MAX_BLUR_POSITION)
  place('gold', () => true)
  place('bomb', () => true)
  return placed
}

// Works out who gets which points and which team the square belongs to.
// `mode` is the power-up that changed who answers: 'steal', 'pass', 'together' or null,
// and `other` is the second team in it.
export function settle({ correct, points, bomb = false, current, mode = null, other = null }) {
  const answering = mode === 'together' ? [current, other] : [mode ? other : current]
  const changes = {}
  if (correct) for (const id of answering) changes[id] = points
  else if (bomb) for (const id of answering) changes[id] = -points

  let owner = correct ? answering[0] : 'wrong'
  if (!correct && mode === 'pass') {
    changes[current] = points
    owner = current
  }
  return { changes, owner }
}

// The index of the team that plays after the current one.
export function nextTurn(turn, teamCount) {
  return (turn + 1) % teamCount
}

// Highest score first; teams with equal scores keep their order.
export function rankTeams(teams) {
  return [...teams].sort((a, b) => b.score - a.score)
}

// Every team that shares the highest score, so more than one means a tie.
export function getWinners(teams) {
  const best = Math.max(...teams.map((team) => team.score))
  return teams.filter((team) => team.score === best)
}

// "Home Alone" becomes "H _ _ _   A _ _ _ _". Letters in a word are joined by
// non-breaking spaces, so a long answer only wraps between words.
export function firstLetters(answer) {
  return answer
    .trim()
    .split(/\s+/)
    .map((word) => {
      let shown = false
      return Array.from(word, (char) => {
        if (!/[\p{L}\p{N}]/u.test(char)) return char
        if (shown) return '_'
        shown = true
        return char
      }).join('\u00a0')
    })
    .join('\u00a0\u00a0 ')
}

export function isGameOver(questions, states) {
  return questions.length > 0 && questions.every((q) => states[q.id])
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
