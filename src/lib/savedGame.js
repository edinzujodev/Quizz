// Games are saved in the browser, one per quiz.
export const gameKey = (quizId) => `quizz:game:${quizId}`

// A game counts as started once a question was played or a team has points.
export const inProgress = (saved) =>
  Object.keys(saved.questionStates ?? {}).length > 0 || saved.teams.some((t) => t.score !== 0)

// 'new', 'playing' or 'finished', for the quiz list.
export function gameStatus(quizId, questionCount) {
  try {
    const saved = JSON.parse(localStorage.getItem(gameKey(quizId)))
    if (!Array.isArray(saved?.teams) || !inProgress(saved)) return 'new'
    const played = Object.values(saved.questionStates).filter(Boolean).length
    return questionCount > 0 && played >= questionCount ? 'finished' : 'playing'
  } catch {
    return 'new' // unreadable or blocked storage
  }
}
