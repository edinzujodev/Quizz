<template>
  <div class="page">
    <div class="admin-head">
      <h1 class="page-title">{{ isSuperAdmin ? 'Admin' : 'My questions' }}</h1>
      <RouterLink v-if="tab === 'quizzes'" to="/builder" class="btn-gold">
        <i class="bi bi-plus-lg"></i> New quiz
      </RouterLink>
      <button v-else-if="tab === 'sets'" class="btn-gold" @click="openSetModal()">
        <i class="bi bi-plus-lg"></i> New category
      </button>
    </div>

    <div class="tabs">
      <button :class="['tab', tab === 'quizzes' && 'tab-active']" @click="tab = 'quizzes'">
        Quizzes <span class="tab-count">{{ quizzes.length }}</span>
      </button>
      <button :class="['tab', tab === 'sets' && 'tab-active']" @click="tab = 'sets'">
        Categories <span class="tab-count">{{ sets.length }}</span>
      </button>
      <button
        v-if="isSuperAdmin"
        :class="['tab', tab === 'approval' && 'tab-active']"
        @click="tab = 'approval'"
      >
        To approve
        <span class="tab-count" :class="{ 'count-pending': pending.length > 0 }">{{
          pending.length
        }}</span>
      </button>
    </div>

    <div v-if="loading" class="center-spin"><div class="spinner"></div></div>

    <!-- ── Quizzes ───────────────────────────────────────────── -->
    <div v-else-if="tab === 'quizzes'" class="rows">
      <div v-for="quiz in quizzes" :key="quiz.id" class="row">
        <span class="row-icon">
          <i class="bi" :class="`bi-${themeIcon(quiz.icon)}`" aria-hidden="true"></i>
        </span>
        <div class="row-main">
          <div class="row-name">{{ quiz.name }}</div>
          <div class="row-note">
            <template v-if="quiz.theme">{{ quiz.theme }} · </template>
            {{ quiz.set_count }} {{ quiz.set_count === 1 ? 'category' : 'categories' }} ·
            {{ formatDate(quiz.date) }}
          </div>
        </div>
        <div class="row-actions">
          <RouterLink class="btn-soft" :to="`/builder/${quiz.id}`">
            <i class="bi bi-pencil"></i> Edit
          </RouterLink>
          <button
            class="btn-soft delete"
            :aria-label="`Delete ${quiz.name}`"
            @click="delQuiz(quiz)"
          >
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
      <p v-if="quizzes.length === 0" class="empty-row">No quizzes yet. Create the first one.</p>
    </div>

    <!-- ── Categories ────────────────────────────────────────── -->
    <template v-else-if="tab === 'sets'">
      <input
        v-model="setSearch"
        class="f-input set-search"
        placeholder="Search categories…"
        aria-label="Search categories"
      />
      <div class="rows">
        <div v-for="set in filteredSets" :key="set.id" class="row">
          <div class="row-main">
            <div class="row-name">
              {{ set.name }}
              <span v-if="set.status !== 'approved'" :class="['status', `status-${set.status}`]">
                {{ set.status === 'pending' ? 'Waiting for approval' : 'Rejected' }}
              </span>
            </div>
            <div v-if="set.status === 'rejected'" class="reject-reason">
              {{ set.rejection_reason || 'No reason given.' }}
              <span v-if="!isSuperAdmin">Edit it and send it again.</span>
            </div>
            <button class="text-btn" :aria-expanded="Boolean(set.open)" @click="toggleAnswers(set)">
              {{ set.open ? 'Hide answers' : 'Show answers' }}
            </button>
            <div v-if="set.open" class="chips">
              <span v-if="!set.questions" class="row-note">Loading…</span>
              <span v-for="q in set.questions" :key="q.id" class="chip">
                <b>{{ q.position * 100 }}</b> {{ q.answer }}
              </span>
            </div>
          </div>
          <div class="row-actions">
            <button
              v-if="isSuperAdmin || set.status !== 'approved'"
              class="btn-soft"
              @click="openSetModal(set)"
            >
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn-soft delete" :aria-label="`Delete ${set.name}`" @click="delSet(set)">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
        <p v-if="filteredSets.length === 0" class="empty-row">No categories found.</p>
      </div>
    </template>

    <!-- ── To approve (super admin only) ─────────────────────── -->
    <div v-else-if="isSuperAdmin" class="rows">
      <div v-for="set in pending" :key="set.id" class="row">
        <div class="row-main">
          <div class="row-name">{{ set.name }}</div>
          <div class="chips">
            <span v-for="q in set.questions" :key="q.id" class="chip">
              <b>{{ q.position * 100 }}</b> {{ q.answer }}
              <a
                v-if="q.image"
                :href="q.image"
                target="_blank"
                rel="noopener"
                :aria-label="`Open picture for ${q.answer}`"
              >
                <i class="bi bi-image"></i>
              </a>
            </span>
          </div>
        </div>
        <div class="row-actions">
          <button class="btn-soft approve" @click="setStatus(set, 'approved')">
            <i class="bi bi-check-lg"></i> Approve
          </button>
          <button class="btn-soft delete" @click="openReject(set)">Reject</button>
        </div>
      </div>
      <p v-if="pending.length === 0" class="empty-row">Nothing is waiting for approval.</p>
    </div>

    <!-- ── Category window ───────────────────────────────────── -->
    <DialogRoot :open="setModal.show" @update:open="(open) => open || closeSetModal()">
      <DialogPortal>
        <DialogOverlay class="v-modal-bg">
          <DialogContent
            class="v-modal set-modal"
            :aria-describedby="undefined"
            @pointer-down-outside="keepOpenForToast"
          >
            <div class="v-modal-head">
              <DialogTitle class="modal-heading">
                {{ setModal.id ? 'Edit category' : 'New category' }}
              </DialogTitle>
              <button class="v-close" aria-label="Close" @click="closeSetModal">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            <div v-if="setModal.loading" class="v-modal-body center-spin">
              <div class="spinner"></div>
            </div>
            <div v-else class="v-modal-body set-form">
              <div>
                <label class="f-label" for="set-name">Category name</label>
                <input
                  id="set-name"
                  v-model="setModal.name"
                  class="f-input"
                  maxlength="100"
                  placeholder="e.g. 90s movies"
                />
              </div>

              <form v-if="canGenerate" class="generate" @submit.prevent="generateQuestions">
                <label class="f-label" for="generate-topic"
                  >Fill it in with Claude (optional)</label
                >
                <div class="generate-row">
                  <input
                    id="generate-topic"
                    v-model="setModal.topic"
                    class="f-input"
                    maxlength="100"
                    placeholder="What should the questions be about?"
                  />
                  <button
                    type="submit"
                    class="btn-soft"
                    :disabled="
                      !setModal.topic.trim() ||
                      setModal.generating ||
                      setModal.saving ||
                      setModal.questions.some((q) => q.uploading)
                    "
                  >
                    <span v-if="setModal.generating" class="mini-spin"></span>
                    <i v-else class="bi bi-stars"></i>
                    {{ setModal.generating ? 'Finding pictures…' : 'Generate' }}
                  </button>
                </div>
              </form>

              <section v-for="(q, idx) in setModal.questions" :key="idx" class="question">
                <h3 class="question-points">{{ (idx + 1) * 100 }} points</h3>
                <PictureField
                  v-model:image="q.image"
                  v-model:uploading="q.uploading"
                  :label="`${(idx + 1) * 100} points`"
                />
                <div class="question-fields">
                  <div>
                    <label class="f-label" :for="`question-${idx}`">Question</label>
                    <textarea
                      :id="`question-${idx}`"
                      v-model="q.question"
                      class="f-input"
                      rows="2"
                      maxlength="500"
                      placeholder="What do players see?"
                    ></textarea>
                  </div>
                  <div>
                    <label class="f-label" :for="`answer-${idx}`">Answer</label>
                    <input
                      :id="`answer-${idx}`"
                      v-model="q.answer"
                      class="f-input"
                      maxlength="500"
                      placeholder="Required"
                    />
                  </div>
                </div>
              </section>
            </div>
            <div class="v-modal-foot set-foot">
              <span class="foot-note">{{ setHint }}</span>
              <button class="btn-ghost" @click="closeSetModal">Cancel</button>
              <button
                class="btn-gold"
                :disabled="
                  setModal.saving || setModal.loading || setModal.generating || !canSaveSet
                "
                @click="saveSet"
              >
                <span v-if="setModal.saving" class="mini-spin"></span>
                {{ isSuperAdmin ? 'Save' : 'Send for approval' }}
              </button>
            </div>
          </DialogContent>
        </DialogOverlay>
      </DialogPortal>
    </DialogRoot>

    <!-- ── Reject Modal ───────────────────────────────────────── -->
    <DialogRoot :open="rejectModal.show" @update:open="(open) => open || closeReject()">
      <DialogPortal>
        <DialogOverlay class="v-modal-bg">
          <DialogContent
            class="v-modal"
            style="width: min(460px, 94vw)"
            :aria-describedby="undefined"
            @pointer-down-outside="keepOpenForToast"
          >
            <div class="v-modal-head">
              <DialogTitle class="modal-heading">Reject “{{ rejectModal.set.name }}”</DialogTitle>
              <button class="v-close" aria-label="Close" @click="closeReject">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            <div class="v-modal-body">
              <label class="f-label"
                >Reason <span class="f-hint">(shown to the editor)</span></label
              >
              <textarea
                v-model="rejectModal.reason"
                class="f-input"
                rows="3"
                maxlength="300"
                placeholder="What should be changed?"
              ></textarea>
            </div>
            <div class="v-modal-foot" style="justify-content: flex-end; gap: 0.5rem">
              <button class="btn-ghost" @click="closeReject">Cancel</button>
              <button
                class="btn-gold"
                :disabled="!rejectModal.reason.trim()"
                @click="confirmReject"
              >
                Reject
              </button>
            </div>
          </DialogContent>
        </DialogOverlay>
      </DialogPortal>
    </DialogRoot>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onBeforeUnmount, onMounted } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { db } from '../lib/db'
import { user, isSuperAdmin } from '../lib/auth'
import { askConfirm, askDiscard } from '../lib/confirm'
import { closeToast, notify, notifyError, notifyUndo } from '../lib/notify'
import { themeIcon } from '../lib/quizTheme'
import PictureField from '../components/PictureField.vue'
import { canGenerate, pickQuestions, requestQuestions } from '../lib/generate'

const route = useRoute()
const tab = ref(route.query.tab ?? (isSuperAdmin.value ? 'quizzes' : 'sets'))
const loading = ref(true)
const allSets = ref([])
const quizzes = ref([])
const setSearch = ref('')

const SET_COLUMNS = 'id, name, status, created_by, rejection_reason, created_at'

// sets visible to current user
const sets = computed(() =>
  isSuperAdmin.value ? allSets.value : allSets.value.filter((s) => s.created_by === user.value?.id)
)

const pending = computed(() => allSets.value.filter((s) => s.status === 'pending'))

const filteredSets = computed(() => {
  const s = setSearch.value.toLowerCase()
  return s ? sets.value.filter((set) => set.name.toLowerCase().includes(s)) : sets.value
})

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function patchSet(id, patch) {
  const idx = allSets.value.findIndex((s) => s.id === id)
  if (idx !== -1) allSets.value[idx] = { ...allSets.value[idx], ...patch }
}

async function fetchQuestions(setId) {
  const { data, error } = await db
    .from('questions')
    .select('id, set_id, position, question, image, answer')
    .eq('set_id', setId)
    .order('position')
  if (error) throw error
  return data
}

async function toggleAnswers(set) {
  const open = !set.open
  patchSet(set.id, { open })
  if (!open || set.questions) return
  try {
    patchSet(set.id, { questions: await fetchQuestions(set.id) })
  } catch (e) {
    patchSet(set.id, { open: false })
    notifyError(e, 'Could not load answers.')
  }
}

// ── Approval ────────────────────────────────────────────────────
async function setStatus(set, status, rejection_reason = null) {
  const { error } = await db.from('sets').update({ status, rejection_reason }).eq('id', set.id)
  if (error) return notifyError(error, 'Could not update the category.')
  patchSet(set.id, { status, rejection_reason })
  notify(status === 'approved' ? `"${set.name}" approved.` : `"${set.name}" rejected.`)
}

const rejectModal = reactive({ show: false, set: null, reason: '' })

function openReject(set) {
  rejectModal.set = set
  rejectModal.reason = ''
  rejectModal.show = true
}

async function closeReject() {
  if (rejectModal.reason.trim() && !(await askDiscard())) return
  rejectModal.show = false
}

async function confirmReject() {
  const { set, reason } = rejectModal
  rejectModal.show = false
  await setStatus(set, 'rejected', reason.trim())
}

// ── Shared by the lists and windows ─────────────────────────────
// Clicking a message in the corner should not close the open window.
function keepOpenForToast(event) {
  if (event.detail.originalEvent.target.closest?.('.toast-msg')) event.preventDefault()
}

// Takes the row out of the list now, and deletes it once Undo is no longer offered.
function removeWithUndo(list, table, row) {
  const index = list.value.findIndex((r) => r.id === row.id)
  if (index === -1) return
  const [removed] = list.value.splice(index, 1)
  const putBack = () => list.value.splice(index, 0, removed)
  notifyUndo(`"${row.name}" deleted.`, {
    undo: putBack,
    commit: async () => {
      const { error } = await db.from(table).delete().eq('id', row.id)
      if (!error) return
      putBack()
      notifyError(error, `Could not delete "${row.name}".`)
    },
  })
}

// ── Quizzes ─────────────────────────────────────────────────────
async function delQuiz(quiz) {
  const title = `Delete quiz "${quiz.name}"?`
  const text = 'Its categories are kept.'
  if (!(await askConfirm({ title, text, action: 'Delete' }))) return
  removeWithUndo(quizzes, 'quizzes', quiz) // quiz_sets rows are removed by ON DELETE CASCADE
}

// ── Set Modal ────────────────────────────────────────────────────
function emptyQuestions() {
  return Array.from({ length: 5 }, () => ({
    question: '',
    image: '',
    answer: '',
    uploading: false,
  }))
}

const setModal = reactive({
  show: false,
  id: null,
  name: '',
  questions: emptyQuestions(),
  saving: false,
  loading: false,
  topic: '',
  generating: false,
})

const canSaveSet = computed(
  () =>
    setModal.name.trim() &&
    setModal.questions.every((q) => q.answer.trim()) &&
    !setModal.questions.some((q) => q.uploading)
)

const setHint = computed(() => {
  if (setModal.loading || setModal.saving) return ''
  if (setModal.questions.some((q) => q.uploading)) return 'Uploading the picture…'
  if (!setModal.name.trim()) return 'Add a category name to save.'
  const missing = setModal.questions.filter((q) => !q.answer.trim()).length
  if (missing) return `${missing} ${missing === 1 ? 'answer is' : 'answers are'} still missing.`
  return isSuperAdmin.value ? '' : 'It appears in quizzes once it is approved.'
})

// What the window held when it opened, to tell whether something was changed.
const setContent = () =>
  JSON.stringify([
    setModal.name,
    setModal.questions.map(({ question, image, answer }) => [question, image, answer]),
  ])
let openedContent = ''

const hasUnsavedSet = () =>
  setModal.show &&
  !setModal.loading &&
  (setModal.generating ||
    setModal.questions.some((q) => q.uploading) ||
    setContent() !== openedContent)

async function closeSetModal() {
  if (setModal.saving) return
  if (hasUnsavedSet() && !(await askDiscard())) return
  setModal.show = false
}

let generateRun = 0

async function generateQuestions() {
  const topic = setModal.topic.trim()
  if (!topic || setModal.generating) return
  const hasContent = setModal.questions.some((q) => q.question || q.image || q.answer)
  const title = 'Replace the questions in this category?'
  if (hasContent && !(await askConfirm({ title, action: 'Replace' }))) return

  const run = ++generateRun
  setModal.generating = true
  try {
    const pool = await requestQuestions({ topic })
    if (run !== generateRun) return // the editor was reopened in the meantime
    const { picked } = pickQuestions(pool, 5)
    setModal.questions = emptyQuestions().map((blank, i) => ({ ...blank, ...picked[i] }))
    if (!setModal.name.trim()) setModal.name = topic
    const count = picked.length
    if (count < 5) notify(`Only ${count} of 5 had a good picture. Add the rest yourself.`, 'error')
  } catch (e) {
    if (run === generateRun) notifyError(e)
  } finally {
    if (run === generateRun) setModal.generating = false
  }
}

async function openSetModal(set = null) {
  const run = ++generateRun
  setModal.topic = ''
  setModal.generating = false
  setModal.id = set?.id ?? null
  setModal.name = set?.name ?? ''
  setModal.saving = false
  setModal.questions = emptyQuestions()
  setModal.loading = false
  setModal.show = true
  openedContent = setContent()
  if (!set) return

  setModal.loading = true
  try {
    const existing = set.questions ?? (await fetchQuestions(set.id))
    patchSet(set.id, { questions: existing })
    if (run !== generateRun) return // another set was opened in the meantime
    setModal.questions = emptyQuestions().map((blank, i) => {
      const q = existing.find((q) => q.position === i + 1)
      return {
        ...blank,
        question: q?.question ?? '',
        image: q?.image ?? '',
        answer: q?.answer ?? '',
      }
    })
    openedContent = setContent()
  } catch (e) {
    if (run !== generateRun) return
    setModal.show = false
    notifyError(e, 'Could not load the category.')
  } finally {
    if (run === generateRun) setModal.loading = false
  }
}

async function saveSet() {
  if (!canSaveSet.value) return
  setModal.saving = true

  // one database function saves the set and all five questions atomically
  const { data: setId, error } = await db.rpc('save_set', {
    p_set_id: setModal.id,
    p_name: setModal.name.trim(),
    p_questions: setModal.questions.map(({ question, image, answer }) => ({
      question,
      image,
      answer,
    })),
  })
  if (error) {
    setModal.saving = false
    return notifyError(error, 'Could not save the category.')
  }

  const { data: saved, error: loadErr } = await db
    .from('sets')
    .select(SET_COLUMNS)
    .eq('id', setId)
    .single()
  setModal.saving = false
  setModal.show = false
  if (loadErr) return notifyError(loadErr, 'Saved, but the list could not be refreshed.')

  const full = { ...saved, open: false, questions: null }
  const idx = allSets.value.findIndex((s) => s.id === setId)
  if (idx !== -1) allSets.value[idx] = full
  else allSets.value.unshift(full)
  notify(isSuperAdmin.value ? 'Category saved.' : 'Category sent for approval.')
}

async function delSet(set) {
  const title = `Delete category "${set.name}"?`
  const text = 'Its questions are deleted too, and it disappears from every quiz that uses it.'
  if (!(await askConfirm({ title, text, action: 'Delete' }))) return
  removeWithUndo(allSets, 'sets', set)
}

// ── Leaving the page ────────────────────────────────────────────
onBeforeRouteLeave(async () => {
  if (hasUnsavedSet() && !(await askDiscard())) return false
  await closeToast() // finish a delete, so the next page does not list it any more
})

function warnBeforeUnload(event) {
  if (hasUnsavedSet()) event.preventDefault()
}
window.addEventListener('beforeunload', warnBeforeUnload)
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeUnload))

// ── Load ────────────────────────────────────────────────────────
onMounted(async () => {
  let setsQuery = db.from('sets').select(SET_COLUMNS).order('created_at', { ascending: false })
  let quizQuery = db.from('quiz_summaries').select('*').order('date', { ascending: false })
  if (!isSuperAdmin.value) {
    setsQuery = setsQuery.eq('created_by', user.value.id)
    quizQuery = quizQuery.eq('created_by', user.value.id)
  }

  const [setsRes, quizRes] = await Promise.all([setsQuery, quizQuery])
  if (setsRes.error) notifyError(setsRes.error, 'Could not load categories.')
  if (quizRes.error) notifyError(quizRes.error, 'Could not load quizzes.')

  allSets.value = (setsRes.data ?? []).map((s) => ({ ...s, open: false, questions: null }))
  quizzes.value = quizRes.data ?? []

  // the approval queue shows image links, so load questions for pending sets only
  const pendingIds = allSets.value.filter((s) => s.status === 'pending').map((s) => s.id)
  if (pendingIds.length) {
    const { data, error } = await db
      .from('questions')
      .select('id, set_id, position, question, image, answer')
      .in('set_id', pendingIds)
      .order('position')
    if (error) notifyError(error, 'Could not load pending questions.')
    for (const id of pendingIds) {
      patchSet(id, { questions: (data ?? []).filter((q) => q.set_id === id) })
    }
  }

  loading.value = false
})
</script>

<style scoped>
.admin-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 44px;
  margin-bottom: 1rem;
}

.tabs {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
}
.tab {
  flex-shrink: 0;
  padding: 0.7rem 0;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--muted);
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}
.tab:hover {
  color: #fff;
}
.tab-active {
  color: #fff;
  border-bottom-color: var(--gold);
}
.tab-count {
  margin-left: 0.3rem;
  color: var(--muted);
  font-weight: 500;
}
.count-pending {
  padding: 1px 8px;
  background: var(--red);
  border-radius: 20px;
  color: #fff;
  font-size: 0.8rem;
}
.center-spin {
  display: flex;
  justify-content: center;
  padding: 3rem;
}

/* one row per quiz or category */
.rows {
  display: grid;
  gap: 0.6rem;
}
.row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.2rem;
  background: #0f1638;
  border-radius: 14px;
}
.row-icon {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  background: rgba(245, 197, 24, 0.12);
  border-radius: 12px;
  color: var(--gold);
  font-size: 1.3rem;
}
.row-main {
  flex: 1;
  min-width: 0;
  display: grid;
  justify-items: start;
  gap: 0.3rem;
}
.row-name {
  color: #fff;
  font-size: 1.05rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.row-note {
  color: var(--muted);
  font-size: 0.88rem;
}
.row-actions {
  display: flex;
  flex-shrink: 0;
  gap: 0.5rem;
}
.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}
.approve {
  background: rgba(34, 197, 94, 0.18);
  color: #86efac;
}
.set-search {
  max-width: 360px;
  margin-bottom: 1rem;
}
.status {
  margin-left: 0.4rem;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 600;
}
.status-pending {
  background: rgba(245, 197, 24, 0.15);
  color: var(--gold);
}
.status-rejected {
  background: rgba(239, 68, 68, 0.18);
  color: #fca5a5;
}
.reject-reason {
  color: #fca5a5;
  font-size: 0.88rem;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.2rem;
}
.chip {
  padding: 4px 10px;
  background: rgba(255, 255, 255, 0.07);
  border-radius: 8px;
  color: #e2e8f0;
  font-size: 0.85rem;
}
.chip b {
  color: var(--gold);
}
.chip a {
  margin-left: 0.2rem;
  color: #93c5fd;
}
.empty-row {
  padding: 3rem 1rem;
  color: var(--muted);
  text-align: center;
}

/* category window */
.modal-heading {
  color: #fff;
  font-size: 1.2rem;
  font-weight: 700;
}
.set-modal {
  width: min(820px, 95vw);
}
.set-form {
  display: grid;
  gap: 1.2rem;
}
.generate-row {
  display: flex;
  gap: 0.6rem;
}
.question {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 0.8rem 1.2rem;
  padding: 1.2rem;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px;
}
.question-points {
  grid-column: 1 / -1;
  color: var(--gold);
  font-size: 1rem;
  font-weight: 700;
}
.question-fields {
  display: grid;
  align-content: start;
  gap: 0.8rem;
}
.question-fields textarea {
  resize: vertical;
}
.set-foot {
  align-items: center;
  justify-content: flex-end;
}
.foot-note {
  flex: 1;
  color: var(--muted);
  font-size: 0.88rem;
}

@media (max-width: 600px) {
  .question {
    grid-template-columns: 1fr;
  }
  .row {
    flex-wrap: wrap;
  }
}
</style>
