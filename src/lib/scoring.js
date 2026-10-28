export const TEAMS = ['t1', 't2']

export function questionPoints(position, doubled = false) {
  return position * 100 * (doubled ? 2 : 1)
}

// Returns the new scores after `team` answers; 'wrong' leaves them unchanged.
export function applyMark(scores, team, points) {
  if (!TEAMS.includes(team)) return { ...scores }
  return { ...scores, [team]: scores[team] + points }
}

export function getWinner(scores) {
  if (scores.t1 === scores.t2) return 'tie'
  return scores.t1 > scores.t2 ? 't1' : 't2'
}

export function isGameOver(questions, states) {
  return questions.length > 0 && questions.every((q) => states[q.id])
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
