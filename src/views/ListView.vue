<template>
  <div class="page">
    <div class="list-head">
      <h1 class="list-title">Select a Quiz</h1>
      <p class="list-sub">Choose a quiz below to start playing</p>
    </div>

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
      <div
        v-for="(quiz, i) in filteredQuizzes"
        :key="quiz.id"
        class="quiz-card"
        :style="{ '--accent': COLORS[i % COLORS.length] }"
        @click="router.push(`/game/${quiz.id}`)"
      >
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-num">#{{ quiz.id }}</span>
            <span class="card-count">{{ quiz.setCount }} set{{ quiz.setCount !== 1 ? 's' : '' }}</span>
          </div>
          <div class="card-name">{{ quiz.name }}</div>
          <div class="card-date">{{ formatDate(quiz.date) }}</div>
        </div>
        <div class="card-play">
          Play <i class="bi bi-play-circle-fill"></i>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router  = useRouter()
const quizzes = ref([])
const search  = ref('')
const loading = ref(true)

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444']

const filteredQuizzes = computed(() => {
  const s = search.value.toLowerCase()
  return quizzes.value.filter(q => q.name.toLowerCase().includes(s))
})

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

onMounted(async () => {
  const [{ data: quizData }, { data: qsData }] = await Promise.all([
    supabase.from('quizzes').select('*').order('date', { ascending: false }),
    supabase.from('quiz_sets').select('quiz_id'),
  ])
  const cm = (qsData || []).reduce((a, r) => { a[r.quiz_id] = (a[r.quiz_id] || 0) + 1; return a }, {})
  quizzes.value = (quizData || []).map(q => ({ ...q, setCount: cm[q.id] ?? 0 }))
  loading.value = false
})
</script>

<style scoped>
.list-head { margin-bottom: 1.8rem; }
.list-title { font-family: 'Bebas Neue', sans-serif; font-size: 2.6rem; letter-spacing: .08em; color: #fff; line-height: 1; }
.list-sub { color: var(--muted); margin-top: .3rem; font-size: .9rem; }

.search-bar { max-width: 420px; margin-bottom: 2rem; }
.center-spin { display: flex; justify-content: center; padding: 4rem; }

.empty-state { text-align: center; padding: 5rem; color: var(--muted); }
.empty-state i { font-size: 3rem; display: block; margin-bottom: 1rem; }
.empty-state a { color: var(--gold); text-decoration: none; }

.quiz-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.quiz-card {
  background: #0d1230;
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: transform .2s, box-shadow .2s;
  position: relative;
  display: flex;
  flex-direction: column;
}
.quiz-card:hover { transform: translateY(-4px); box-shadow: 0 12px 40px rgba(0,0,0,.5); border-color: var(--accent); }

.card-glow { position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--accent); }
.card-body { padding: 1.2rem 1.2rem .8rem; flex: 1; }

.card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: .8rem; }
.card-num { font-size: .75rem; font-weight: 700; color: var(--muted); }
.card-count { background: rgba(255,255,255,.06); border: 1px solid var(--border); border-radius: 20px; padding: 2px 10px; font-size: .72rem; font-weight: 600; color: var(--muted); }
.card-name { font-size: 1.2rem; font-weight: 700; color: #fff; margin-bottom: .4rem; line-height: 1.3; }
.card-date { font-size: .78rem; color: var(--muted); }

.card-play { padding: .75rem 1.2rem; border-top: 1px solid var(--border); color: var(--accent); font-weight: 700; font-size: .85rem; display: flex; align-items: center; gap: .4rem; transition: background .15s; }
.quiz-card:hover .card-play { background: rgba(255,255,255,.03); }
</style>
