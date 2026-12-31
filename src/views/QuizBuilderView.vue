<template>
  <div class="page builder">
    <RouterLink to="/admin?tab=quizzes" class="back-link">
      <i class="bi bi-chevron-left" aria-hidden="true"></i>All quizzes
    </RouterLink>
    <h1 class="page-title">{{ editId ? 'Edit quiz' : 'New quiz' }}</h1>

    <div v-if="loading" class="center-spin"><div class="spinner"></div></div>

    <div v-else-if="loadError" class="empty-state">
      <i class="bi bi-exclamation-triangle"></i>
      <p>{{ loadError }}</p>
    </div>

    <template v-else>
      <section class="panel details">
        <div>
          <label class="f-label" for="quiz-name">Quiz name</label>
          <input
            id="quiz-name"
            v-model="quizName"
            class="f-input quiz-name-input"
            placeholder="e.g. Friday night quiz"
            maxlength="100"
          />
        </div>
        <div>
          <label class="f-label" for="quiz-theme">Theme on the quiz card (optional)</label>
          <input
            id="quiz-theme"
            v-model="theme"
            class="f-input"
            placeholder="e.g. Winter holidays"
            maxlength="200"
          />
        </div>
        <IconPicker v-if="theme.trim()" v-model="icon" class="icon-row" />
      </section>

      <div class="pick-head">
        <h2 class="pick-title">Choose categories</h2>
        <input
          v-model="search"
          class="f-input search-bar"
          placeholder="Search categories…"
          aria-label="Search categories"
          autocomplete="off"
        />
      </div>

      <p v-if="filtered.length === 0" class="empty-state">
        {{ search ? 'No category matches your search.' : 'No approved categories yet.' }}
      </p>
      <div v-else class="sets-grid">
        <div
          v-for="set in filtered"
          :key="set.id"
          class="set-card"
          :class="{ 'set-selected': selected.has(set.id) }"
        >
          <label class="set-card-head">
            <input
              type="checkbox"
              class="set-check"
              :checked="selected.has(set.id)"
              @change="toggle(set.id)"
            />
            <span class="set-name">{{ set.name }}</span>
          </label>
          <button class="text-btn" :aria-expanded="set.open" @click="togglePreview(set)">
            {{ set.open ? 'Hide answers' : 'Show answers' }}
          </button>
          <ol v-if="set.open" class="set-questions">
            <li v-if="!set.questions">Loading…</li>
            <li v-for="q in set.questions" :key="q.id">
              <b>{{ q.position * 100 }}</b>
              <span class="q-answer">{{ q.answer }}</span>
              <a
                v-if="q.image"
                :href="q.image"
                target="_blank"
                rel="noopener"
                :aria-label="`Open picture for ${q.answer}`"
              >
                <i class="bi bi-image"></i>
              </a>
            </li>
          </ol>
        </div>
      </div>

      <div class="save-bar">
        <span class="save-note">{{ hint }}</span>
        <RouterLink to="/admin?tab=quizzes" class="btn-ghost">Cancel</RouterLink>
        <button class="btn-gold" :disabled="saving || !canSave" @click="save">
          <span v-if="saving" class="mini-spin"></span>
          {{ editId ? 'Save changes' : 'Create quiz' }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, onMounted } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { db } from '../lib/db'
import { user, isSuperAdmin } from '../lib/auth'
import { askDiscard } from '../lib/confirm'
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

const canSave = computed(() => Boolean(quizName.value.trim()) && selected.value.size > 0)
const hint = computed(() => {
  const n = selected.value.size
  if (!quizName.value.trim()) return 'Add a quiz name to save.'
  return n
    ? `${n} ${n === 1 ? 'category' : 'categories'} chosen`
    : 'Choose at least one category to save.'
})

// ── Unsaved changes ─────────────────────────────────────────────
const content = () =>
  JSON.stringify([
    quizName.value,
    theme.value,
    icon.value,
    [...selected.value].sort((a, b) => a - b),
  ])
let savedContent = content()
const hasChanges = () => content() !== savedContent

onBeforeRouteLeave(async () => {
  if (saving.value) return false
  return !hasChanges() || askDiscard()
})
function warnBeforeUnload(event) {
  if (hasChanges()) event.preventDefault()
}
window.addEventListener('beforeunload', warnBeforeUnload)
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeUnload))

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
  if (!canSave.value) return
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

  savedContent = content()
  if (themeSaved) notify(`"${quizName.value.trim()}" saved.`)
  router.push('/admin?tab=quizzes')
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
      // chosen ones first, but only when the page opens, so nothing jumps while choosing
      sets.value.sort((a, b) => selected.value.has(b.id) - selected.value.has(a.id))
      savedContent = content()
    }
  }
  loading.value = false
})
</script>

<style scoped>
.builder {
  padding-bottom: 0;
}
.builder > * {
  max-width: 1100px;
  margin-inline: auto;
}
.back-link {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--muted);
  font-size: 0.9rem;
  text-decoration: none;
}
.back-link:hover {
  color: #fff;
}
.page-title {
  margin-block: 0.5rem 1.2rem;
}
.panel {
  padding: 1.4rem;
  background: #0f1638;
  border-radius: 16px;
}
.details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 1.2rem;
}
.icon-row {
  grid-column: 1 / -1;
}
.pick-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block: 2rem 1rem;
}
.pick-title {
  color: #fff;
  font-size: 1.2rem;
  font-weight: 700;
}
.search-bar {
  max-width: 300px;
}
.center-spin {
  display: flex;
  justify-content: center;
  padding: 4rem;
}
.empty-state {
  padding: 4rem 1rem;
  color: var(--muted);
  text-align: center;
}
.empty-state i {
  display: block;
  margin-bottom: 1rem;
  font-size: 2.5rem;
}

.sets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  align-items: start;
  gap: 0.8rem;
}
.set-card {
  padding: 1rem 1.1rem;
  background: #0f1638;
  border-radius: 14px;
  box-shadow: inset 0 0 0 2px transparent;
  transition: box-shadow 0.15s;
}
.set-card:hover {
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.15);
}
.set-selected,
.set-selected:hover {
  background: rgba(245, 197, 24, 0.1);
  box-shadow: inset 0 0 0 2px var(--gold);
}
.set-card-head {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin: -1rem -1.1rem 0;
  padding: 1rem 1.1rem 0.5rem;
  cursor: pointer;
}
.set-check {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  accent-color: var(--gold);
  cursor: pointer;
}
.set-name {
  color: #fff;
  font-weight: 600;
  line-height: 1.3;
}
.set-questions {
  display: grid;
  gap: 0.35rem;
  margin-top: 0.6rem;
  list-style: none;
  color: #cbd5e1;
  font-size: 0.88rem;
}
.set-questions li {
  display: flex;
  gap: 0.6rem;
}
.set-questions b {
  color: var(--gold);
}
.set-questions a {
  color: #93c5fd;
}
.q-answer {
  flex: 1;
}

.save-bar {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-top: 1.5rem;
  padding: 1rem 0;
  background: var(--bg);
  border-top: 1px solid var(--border);
}
.save-note {
  flex: 1;
  color: #cbd5e1;
  font-size: 0.92rem;
}
</style>
