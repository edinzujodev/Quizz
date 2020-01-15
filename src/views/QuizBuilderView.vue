<template>
  <div class="page">
    <div class="builder-header">
      <div class="builder-title-wrap">
        <h1 class="builder-title">Create Quiz</h1>
        <span class="sel-badge">{{ selected.size }} set{{ selected.size !== 1 ? 's' : '' }} selected</span>
      </div>
      <div class="builder-actions">
        <input v-model="quizName" class="f-input quiz-name-input" placeholder="Quiz name…" />
        <button
          class="btn-gold"
          :disabled="saving || !quizName.trim() || selected.size === 0"
          @click="save"
          style="white-space:nowrap"
        >
          <span v-if="saving" class="mini-spin"></span>
          Save Quiz
        </button>
      </div>
    </div>

    <input v-model="search" class="f-input search-bar" placeholder="Search sets…" autocomplete="off" />

    <div v-if="loading" class="center-spin"><div class="spinner"></div></div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <i class="bi bi-collection"></i>
      <p>No approved sets available yet.</p>
    </div>

    <div v-else class="sets-grid">
      <div
        v-for="set in filtered"
        :key="set.id"
        class="set-card"
        :class="{ 'set-selected': selected.has(set.id) }"
        @click="toggle(set.id)"
      >
        <div class="set-card-head">
          <div class="set-check" :class="{ checked: selected.has(set.id) }">
            <i v-if="selected.has(set.id)" class="bi bi-check"></i>
          </div>
          <span class="set-name">{{ set.name }}</span>
        </div>
        <ol class="set-questions">
          <li v-for="q in set.questions" :key="q.id" class="set-q-row">
            <span class="q-pts">{{ q.position * 100 }}</span>
            <span class="q-answer">{{ q.answer }}</span>
            <a v-if="q.image" :href="q.image" target="_blank" class="q-img-link" @click.stop>
              <i class="bi bi-image"></i>
            </a>
          </li>
        </ol>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="slide-up">
        <div v-if="toast" class="toast-msg">
          <i class="bi bi-check-circle-fill"></i> {{ toast }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '../lib/supabase'
import { user } from '../lib/auth'

const sets     = ref([])
const search   = ref('')
const loading  = ref(true)
const quizName = ref('')
const selected = ref(new Set())
const saving   = ref(false)
const toast    = ref('')

const filtered = computed(() => {
  const s = search.value.toLowerCase()
  return s ? sets.value.filter(set => set.name.toLowerCase().includes(s)) : sets.value
})

function toggle(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}

async function save() {
  if (!quizName.value.trim() || !selected.value.size) return
  saving.value = true
  const { data: quiz } = await supabase
    .from('quizzes')
    .insert({ name: quizName.value.trim(), created_by: user.value.id })
    .select()
    .single()

  if (quiz) {
    await supabase.from('quiz_sets').insert(
      [...selected.value].map(set_id => ({ quiz_id: quiz.id, set_id }))
    )
    toast.value = `"${quiz.name}" saved with ${selected.value.size} set${selected.value.size !== 1 ? 's' : ''}!`
    setTimeout(() => { toast.value = '' }, 3500)
    quizName.value = ''
    selected.value = new Set()
  }
  saving.value = false
}

onMounted(async () => {
  const [{ data: setsData }, { data: qData }] = await Promise.all([
    supabase.from('sets').select('id, name').eq('status', 'approved').order('name'),
    supabase.from('questions').select('id, set_id, position, answer, image').order('position'),
  ])

  const qMap = {}
  for (const q of (qData || [])) {
    if (!qMap[q.set_id]) qMap[q.set_id] = []
    qMap[q.set_id].push(q)
  }

  sets.value = (setsData || []).map(s => ({ ...s, questions: qMap[s.id] ?? [] }))
  loading.value = false
})
</script>

<style scoped>
.builder-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.2rem;
}
.builder-title-wrap { display: flex; align-items: center; gap: .8rem; }
.builder-title { font-family: 'Bebas Neue', sans-serif; font-size: 2rem; letter-spacing: .06em; color: #fff; }
.sel-badge {
  background: rgba(245,197,24,.12);
  border: 1px solid rgba(245,197,24,.3);
  border-radius: 20px;
  padding: 3px 12px;
  font-size: .75rem;
  font-weight: 700;
  color: var(--gold);
}
.builder-actions { display: flex; gap: .6rem; align-items: center; }
.quiz-name-input { min-width: 220px; }

.search-bar { max-width: 380px; margin-bottom: 1.4rem; }

.center-spin { display: flex; justify-content: center; padding: 4rem; }

.empty-state { text-align: center; padding: 5rem; color: var(--muted); }
.empty-state i { font-size: 3rem; display: block; margin-bottom: 1rem; }

.sets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.set-card {
  background: #0d1230;
  border: 2px solid var(--border);
  border-radius: 14px;
  padding: 1rem 1.1rem;
  cursor: pointer;
  transition: border-color .15s, box-shadow .15s;
}
.set-card:hover { border-color: rgba(255,255,255,.18); }
.set-selected {
  border-color: var(--gold) !important;
  background: rgba(245,197,24,.04);
  box-shadow: 0 0 0 3px rgba(245,197,24,.12);
}

.set-card-head {
  display: flex;
  align-items: center;
  gap: .7rem;
  margin-bottom: .85rem;
}

.set-check {
  width: 20px; height: 20px;
  border: 2px solid #334155;
  border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 1rem; color: #000;
  flex-shrink: 0;
  transition: all .15s;
}
.set-check.checked { background: var(--gold); border-color: var(--gold); }

.set-name {
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
}

.set-questions {
  list-style: none;
  padding: 0; margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.set-q-row {
  display: flex;
  align-items: center;
  gap: .5rem;
  font-size: .8rem;
}

.q-pts {
  font-family: 'Bebas Neue', sans-serif;
  font-size: .85rem;
  color: var(--gold);
  min-width: 32px;
  flex-shrink: 0;
}

.q-answer {
  color: #94a3b8;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.q-img-link { color: #475569; text-decoration: none; font-size: .8rem; flex-shrink: 0; }
.q-img-link:hover { color: var(--blue); }

.mini-spin {
  display: inline-block;
  width: 12px; height: 12px;
  border: 2px solid rgba(0,0,0,.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin .6s linear infinite;
  margin-right: 4px;
  vertical-align: middle;
}
@keyframes spin { to { transform: rotate(360deg); } }

.toast-msg {
  position: fixed;
  bottom: 1.5rem; right: 1.5rem;
  background: var(--green); color: #000;
  font-weight: 700; font-size: .9rem;
  padding: .75rem 1.2rem; border-radius: 10px;
  display: flex; align-items: center; gap: .5rem;
  box-shadow: 0 8px 30px rgba(0,0,0,.4); z-index: 1200;
}
.slide-up-enter-active, .slide-up-leave-active { transition: all .3s; }
.slide-up-enter-from { opacity: 0; transform: translateY(16px); }
.slide-up-leave-to   { opacity: 0; transform: translateY(16px); }
</style>
