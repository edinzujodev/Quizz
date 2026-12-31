<template>
  <div class="page">
    <input
      v-model="search"
      class="f-input search-bar"
      placeholder="Search quizzes…"
      autocomplete="off"
    />

    <div v-if="loading" class="center-spin">
      <div class="spinner"></div>
    </div>

    <div v-else-if="filteredQuizzes.length === 0" class="empty-state">
      <i class="bi bi-collection"></i>
      <p>No quizzes found. <RouterLink to="/builder">Create one →</RouterLink></p>
    </div>

    <div v-else class="quiz-grid">
      <RouterLink
        v-for="(quiz, i) in filteredQuizzes"
        :key="quiz.id"
        class="quiz-card"
        :style="{ '--accent': COLORS[i % COLORS.length] }"
        :to="`/game/${quiz.id}`"
      >
        <div v-if="quiz.theme" class="card-theme">
          <i class="bi" :class="`bi-${themeIcon(quiz.icon)}`" aria-hidden="true"></i>
          <span class="card-theme-text">{{ quiz.theme }}</span>
        </div>
        <div class="card-body">
          <span v-if="STATUS[status(quiz)].badge" class="card-badge">
            {{ STATUS[status(quiz)].badge }}
          </span>
          <div class="card-name">{{ quiz.name }}</div>
          <div v-if="!quiz.theme" class="card-topics">{{ topics(quiz) }}</div>
          <div class="card-date">{{ formatDate(quiz.date) }}</div>
        </div>
        <div class="card-play">
          {{ STATUS[status(quiz)].action }} <i class="bi bi-play-circle-fill"></i>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { db } from '../lib/db'
import { notifyError } from '../lib/notify'
import { gameStatus } from '../lib/savedGame'
import { themeIcon } from '../lib/quizTheme'

const quizzes = ref([])
const search = ref('')
const loading = ref(true)
const quizSets = ref({}) // quiz id → its sets, as { id, name }

const STATUS = {
  new: { action: 'Play' },
  playing: { action: 'Continue', badge: 'In progress' },
  finished: { action: 'See result', badge: 'Finished' },
}
const SHOWN_TOPICS = 3

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444']

const filteredQuizzes = computed(() => {
  const s = search.value.toLowerCase()
  return quizzes.value.filter((q) => q.name.toLowerCase().includes(s))
})

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const setsOf = (quiz) => quizSets.value[quiz.id] ?? []
const status = (quiz) => gameStatus(quiz.id, setsOf(quiz).length * 5)

function topics(quiz) {
  const names = setsOf(quiz).map((set) => set.name)
  if (!names.length) return `${quiz.set_count} ${quiz.set_count === 1 ? 'category' : 'categories'}`
  const more = names.length - SHOWN_TOPICS
  return names.slice(0, SHOWN_TOPICS).join(' · ') + (more > 0 ? ` +${more}` : '')
}

// The categories are an extra: without them the list still works.
async function loadSets() {
  const [links, sets] = await Promise.all([
    db.from('quiz_sets').select('quiz_id, set_id'),
    db.from('sets').select('id, name').eq('status', 'approved').order('name'),
  ])
  if (links.error || sets.error) return
  const result = {}
  for (const set of sets.data) {
    for (const link of links.data.filter((l) => l.set_id === set.id)) {
      ;(result[link.quiz_id] ??= []).push(set)
    }
  }
  quizSets.value = result
}

onMounted(async () => {
  loadSets()
  const { data, error } = await db
    .from('quiz_summaries')
    .select('*')
    .order('date', { ascending: false })
  if (error) notifyError(error, 'Could not load quizzes.')
  quizzes.value = data ?? []
  loading.value = false
})
</script>

<style scoped>
.search-bar {
  max-width: 420px;
  margin-bottom: 2rem;
}
.center-spin {
  display: flex;
  justify-content: center;
  padding: 4rem;
}

.empty-state {
  text-align: center;
  padding: 5rem;
  color: var(--muted);
}
.empty-state i {
  font-size: 3rem;
  display: block;
  margin-bottom: 1rem;
}
.empty-state a {
  color: var(--gold);
  text-decoration: none;
}

.quiz-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.quiz-card {
  background: #0d1230;
  border: 1px solid var(--border);
  border-top: 3px solid var(--accent);
  border-radius: 14px;
  overflow: hidden;
  color: inherit;
  text-decoration: none;
  transition:
    transform 0.2s,
    box-shadow 0.2s;
  position: relative;
  display: flex;
  flex-direction: column;
}
.quiz-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
  border-color: var(--accent);
}

.quiz-card:focus-visible {
  outline: 3px solid var(--gold);
  outline-offset: 2px;
}

.card-badge {
  float: right;
  margin-left: 0.6rem;
  padding: 3px 10px;
  border-radius: 20px;
  background: var(--gold);
  color: #000;
  font-size: 0.72rem;
  font-weight: 700;
}
.card-theme {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-height: 92px;
  padding: 1rem 1.2rem;
  background: linear-gradient(120deg, color-mix(in srgb, var(--accent) 60%, #0d1230), #0d1230);
}
.card-theme .bi {
  font-size: 2.2rem;
  line-height: 1;
  color: #fff;
}
.card-theme-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: #fff;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.card-body {
  padding: 1.2rem 1.2rem 0.8rem;
  flex: 1;
}

.card-name {
  font-size: 1.2rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 0.4rem;
  line-height: 1.3;
}
.card-topics {
  margin-bottom: 0.5rem;
  color: #cbd5e1;
  font-size: 0.85rem;
  line-height: 1.45;
}
.card-date {
  font-size: 0.78rem;
  color: #94a3b8;
}

.card-play {
  padding: 0.75rem 1.2rem;
  border-top: 1px solid var(--border);
  color: var(--accent);
  font-weight: 700;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  transition: background 0.15s;
}
.quiz-card:hover .card-play {
  background: rgba(255, 255, 255, 0.03);
}
</style>
