<template>
  <div class="page">
    <div class="builder-header">
      <div class="builder-title-wrap">
        <h1 class="builder-title">{{ editId ? 'Edit Quiz' : 'Create Quiz' }}</h1>
        <span class="sel-badge"
          >{{ selected.size }} set{{ selected.size !== 1 ? 's' : '' }} selected</span
        >
      </div>
      <div class="builder-actions">
        <input
          v-model="quizName"
          class="f-input quiz-name-input"
          placeholder="Quiz name…"
          maxlength="100"
        />
        <button
          class="btn-gold"
          :disabled="saving || !quizName.trim() || selected.size === 0"
          style="white-space: nowrap"
          @click="save"
        >
          <span v-if="saving" class="mini-spin"></span>
          {{ editId ? 'Save Changes' : 'Save Quiz' }}
        </button>
      </div>
    </div>

    <div class="theme-row">
      <div class="theme-field">
        <label class="f-label" for="quiz-theme">Theme (optional, shown on the quiz list)</label>
        <input
          id="quiz-theme"
          v-model="theme"
          class="f-input"
          placeholder="e.g. Winter holidays"
          maxlength="200"
        />
      </div>
      <IconPicker v-if="theme.trim()" v-model="icon" />
    </div>

    <input
      v-model="search"
      class="f-input search-bar"
      placeholder="Search sets…"
      autocomplete="off"
    />

    <div v-if="loading" class="center-spin"><div class="spinner"></div></div>

    <div v-else-if="loadError" class="empty-state">
      <i class="bi bi-exclamation-triangle"></i>
      <p>{{ loadError }}</p>
    </div>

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
        <button class="preview-btn" @click.stop="togglePreview(set)">
          <i class="bi" :class="set.open ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
          {{ set.open ? 'Hide answers' : 'Preview answers' }}
        </button>
        <ol v-if="set.open" class="set-questions">
          <li v-if="!set.questions" class="set-q-row">Loading…</li>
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { db } from '../lib/db'
import { user, isSuperAdmin } from '../lib/auth'
import { notify, notifyError } from '../lib/notify'
import { DEFAULT_ICON, saveTheme, themeIcon } from '../lib/quizTheme'
import IconPicker from '../components/IconPicker.vue'

const route = useRoute()
const router = useRouter()
const editId = route.params.id ? Number(route.params.id) : null

const sets = ref([])
const search = ref('')
const loading = ref(true)
const loadError = ref('')
const quizName = ref('')
const theme = ref('')
const icon = ref(DEFAULT_ICON)
const selected = ref(new Set())
const saving = ref(false)

const filtered = computed(() => {
  const s = search.value.toLowerCase()
  return s ? sets.value.filter((set) => set.name.toLowerCase().includes(s)) : sets.value
})

function toggle(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}

async function togglePreview(set) {
  set.open = !set.open
  if (!set.open || set.questions) return
  const { data, error } = await db
    .from('questions')
    .select('id, position, answer, image')
    .eq('set_id', set.id)
    .order('position')
  if (error) {
    set.open = false
    return notifyError(error, 'Could not load answers.')
  }
  set.questions = data
}

async function save() {
  if (!quizName.value.trim() || !selected.value.size) return
  saving.value = true
  const { data: id, error } = await db.rpc('save_quiz', {
    p_quiz_id: editId,
    p_name: quizName.value.trim(),
    p_set_ids: [...selected.value],
  })
  if (error) {
    saving.value = false
    return notifyError(error, 'Could not save the quiz.')
  }
  const themeSaved = await saveTheme(id, theme.value, icon.value)
  saving.value = false

  const n = selected.value.size
  if (themeSaved) notify(`"${quizName.value.trim()}" saved with ${n} set${n !== 1 ? 's' : ''}!`)
  if (editId) return router.push('/admin?tab=quizzes')
  quizName.value = ''
  theme.value = ''
  icon.value = DEFAULT_ICON
  selected.value = new Set()
  return id
}

onMounted(async () => {
  const requests = [db.from('sets').select('id, name').eq('status', 'approved').order('name')]
  if (editId) {
    requests.push(
      db.from('quizzes').select('name, created_by, theme, icon').eq('id', editId).maybeSingle(),
      db.from('quiz_sets').select('set_id').eq('quiz_id', editId)
    )
  }
  const [setsRes, quizRes, quizSetsRes] = await Promise.all(requests)

  const failed = setsRes.error || quizRes?.error || quizSetsRes?.error
  if (failed) {
    loadError.value = failed.message
  } else if (editId && !quizRes.data) {
    loadError.value = 'Quiz not found.'
  } else if (editId && quizRes.data.created_by !== user.value.id && !isSuperAdmin.value) {
    loadError.value = 'You can only edit quizzes you created.'
  } else {
    sets.value = setsRes.data.map((s) => ({ ...s, open: false, questions: null }))
    if (editId) {
      quizName.value = quizRes.data.name
      theme.value = quizRes.data.theme ?? ''
      icon.value = themeIcon(quizRes.data.icon)
      selected.value = new Set(quizSetsRes.data.map((r) => r.set_id))
    }
  }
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
.builder-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}
.builder-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  letter-spacing: 0.06em;
  color: #fff;
}
.sel-badge {
  background: rgba(245, 197, 24, 0.12);
  border: 1px solid rgba(245, 197, 24, 0.3);
  border-radius: 20px;
  padding: 3px 12px;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--gold);
}
.builder-actions {
  display: flex;
  gap: 0.6rem;
  align-items: center;
}
.quiz-name-input {
  min-width: 220px;
}

.theme-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
  margin-bottom: 1.4rem;
}
.theme-field {
  flex: 0 1 380px;
}

.search-bar {
  max-width: 380px;
  margin-bottom: 1.4rem;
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
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.set-card:hover {
  border-color: rgba(255, 255, 255, 0.18);
}
.set-selected {
  border-color: var(--gold) !important;
  background: rgba(245, 197, 24, 0.04);
  box-shadow: 0 0 0 3px rgba(245, 197, 24, 0.12);
}

.set-card-head {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 0.85rem;
}

.set-check {
  width: 20px;
  height: 20px;
  border: 2px solid #334155;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  color: #000;
  flex-shrink: 0;
  transition: all 0.15s;
}
.set-check.checked {
  background: var(--gold);
  border-color: var(--gold);
}

.set-name {
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
}

.preview-btn {
  background: none;
  border: none;
  color: var(--muted);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 0.3rem 0;
  margin-top: 0.4rem;
}
.preview-btn:hover {
  color: #fff;
}
.set-questions {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.set-q-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
}

.q-pts {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 0.85rem;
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

.q-img-link {
  color: #475569;
  text-decoration: none;
  font-size: 0.8rem;
  flex-shrink: 0;
}
.q-img-link:hover {
  color: var(--blue);
}

.mini-spin {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(0, 0, 0, 0.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  margin-right: 4px;
  vertical-align: middle;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
