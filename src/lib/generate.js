// Talks to scripts/generate-set-plugin.js, which only exists in the local dev server.
export const canGenerate = import.meta.env.DEV

async function post(path, options) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'The generator did not respond.')
  return data
}

export const requestQuestions = async (options) => (await post('/@generate-set', options)).questions
export const requestCategories = async (options) =>
  (await post('/@generate-plan', options)).categories

// "Šibenik " and "sibenik" count as the same answer.
export function answerKey(answer) {
  return answer
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()
}

// Picks questions spread over the whole easy-to-hard range, skipping answers that
// are already used. The rest are returned as spares.
export function pickQuestions(pool, count, usedAnswers = []) {
  const seen = new Set(usedAnswers.map(answerKey))
  const fresh = pool.filter(({ answer }) => {
    const key = answerKey(answer)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (fresh.length <= count) return { picked: fresh, spares: [] }

  const step = count > 1 ? (fresh.length - 1) / (count - 1) : 0
  const chosen = new Set(Array.from({ length: count }, (_, i) => Math.round(i * step)))
  return {
    picked: fresh.filter((_, i) => chosen.has(i)),
    spares: fresh.filter((_, i) => !chosen.has(i)),
  }
}
