export const MIN_TEAMS = 2
export const MAX_TEAMS = 4

export function questionPoints(position, doubled = false) {
  return position * 100 * (doubled ? 2 : 1)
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

export function isGameOver(questions, states) {
  return questions.length > 0 && questions.every((q) => states[q.id])
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
