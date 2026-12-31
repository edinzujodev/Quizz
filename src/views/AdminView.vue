<template>
  <div class="page">
    <h1 class="admin-title">{{ isSuperAdmin ? 'Admin Panel' : 'My Sets' }}</h1>

    <div class="tabs">
      <button :class="['tab', tab === 'sets' && 'tab-active']" @click="tab = 'sets'">
        <i class="bi bi-collection"></i>
        {{ isSuperAdmin ? 'All Sets' : 'My Sets' }}
        <span class="tab-count">{{ sets.length }}</span>
      </button>
      <button
        v-if="isSuperAdmin"
        :class="['tab', tab === 'approval' && 'tab-active']"
        @click="tab = 'approval'"
      >
        <i class="bi bi-hourglass-split"></i> Approval Queue
        <span class="tab-count" :class="{ 'count-pending': pending.length > 0 }">{{
          pending.length
        }}</span>
      </button>
      <button :class="['tab', tab === 'quizzes' && 'tab-active']" @click="tab = 'quizzes'">
        <i class="bi bi-collection-play"></i> Quizzes
        <span class="tab-count">{{ quizzes.length }}</span>
      </button>
    </div>

    <!-- ── SETS tab ───────────────────────────────────────────── -->
    <div v-if="tab === 'sets'">
      <div class="section-bar">
        <input
          v-model="setSearch"
          class="f-input"
          placeholder="Search sets…"
          style="max-width: 280px"
        />
        <button class="btn-gold" @click="openSetModal()">
          <i class="bi bi-plus-lg"></i> New Set
        </button>
      </div>

      <div v-if="loading" class="center-spin"><div class="spinner"></div></div>

      <div v-else class="sets-list">
        <div v-for="set in filteredSets" :key="set.id" class="set-row">
          <div class="set-row-main">
            <div class="set-row-info">
              <span class="set-row-name">{{ set.name }}</span>
              <span class="status-badge" :class="`status-${set.status}`">{{ set.status }}</span>
              <button class="link-btn" @click="toggleAnswers(set)">
                {{ set.open ? 'Hide answers' : 'Show answers' }}
              </button>
            </div>
            <div v-if="set.status === 'rejected'" class="reject-reason">
              <i class="bi bi-exclamation-circle"></i>
              {{ set.rejection_reason || 'No reason given.' }}
              <span v-if="!isSuperAdmin">Edit the set and resubmit it for review.</span>
            </div>
            <div v-if="set.open" class="set-row-answers">
              <span v-if="!set.questions" class="section-note">Loading…</span>
              <span v-for="q in set.questions" :key="q.id" class="answer-chip">
                <span class="chip-pts">{{ q.position * 100 }}</span>
                {{ q.answer }}
              </span>
            </div>
          </div>
          <div class="set-row-actions">
            <button
              v-if="isSuperAdmin || set.status !== 'approved'"
              class="btn-primary-soft"
              title="Edit"
              @click="openSetModal(set)"
            >
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn-danger-soft" title="Delete" @click="delSet(set)">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
        <div v-if="filteredSets.length === 0" class="empty-row-full">No sets found.</div>
      </div>
    </div>

    <!-- ── APPROVAL QUEUE (super admin only) ─────────────────── -->
    <div v-if="tab === 'approval' && isSuperAdmin">
      <div v-if="pending.length === 0" class="empty-state">
        <i class="bi bi-check2-all"></i>
        <p>No sets waiting for approval.</p>
      </div>
      <div v-else class="sets-list">
        <div v-for="set in pending" :key="set.id" class="set-row">
          <div class="set-row-main">
            <div class="set-row-info">
              <span class="set-row-name">{{ set.name }}</span>
            </div>
            <div class="set-row-answers">
              <span v-for="q in set.questions" :key="q.id" class="answer-chip">
                <span class="chip-pts">{{ q.position * 100 }}</span>
                {{ q.answer }}
                <a v-if="q.image" :href="q.image" target="_blank" class="chip-img" @click.stop>
                  <i class="bi bi-image"></i>
                </a>
              </span>
            </div>
          </div>
          <div class="set-row-actions">
            <button class="btn-approve" @click="setStatus(set, 'approved')">
              <i class="bi bi-check-lg"></i> Approve
            </button>
            <button class="btn-danger-soft" title="Reject" @click="openReject(set)">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── QUIZZES tab ───────────────────────────────────────── -->
    <div v-if="tab === 'quizzes'">
      <div class="section-bar">
        <span class="section-note"
          >To create a quiz go to
          <RouterLink to="/builder" class="link-gold">Create Quiz</RouterLink>.</span
        >
      </div>
      <div v-if="loading" class="center-spin"><div class="spinner"></div></div>
      <div v-else class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th style="width: 50px">#</th>
              <th>Quiz Name</th>
              <th style="width: 120px">Date</th>
              <th style="width: 80px">Sets</th>
              <th style="width: 130px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="quiz in quizzes" :key="quiz.id">
              <td class="td-id">{{ quiz.id }}</td>
              <td>
                <div v-if="renamingId === quiz.id" class="inline-rename">
                  <input
                    ref="renameInput"
                    v-model="renameVal"
                    class="f-input"
                    style="padding: 0.3rem 0.6rem; font-size: 0.85rem"
                    autofocus
                    @keyup.enter="saveRename(quiz)"
                    @keyup.escape="renamingId = null"
                  />
                  <button
                    class="btn-gold"
                    style="padding: 0.3rem 0.7rem; font-size: 0.8rem"
                    @click="saveRename(quiz)"
                  >
                    Save
                  </button>
                  <button
                    class="btn-ghost"
                    style="padding: 0.3rem 0.7rem; font-size: 0.8rem"
                    @click="renamingId = null"
                  >
                    Cancel
                  </button>
                </div>
                <span v-else class="qv-name">{{ quiz.name }}</span>
              </td>
              <td class="td-date">{{ formatDate(quiz.date) }}</td>
              <td class="td-qcount">{{ quiz.set_count }}</td>
              <td class="td-actions">
                <RouterLink class="btn-primary-soft" :to="`/builder/${quiz.id}`" title="Edit sets">
                  <i class="bi bi-sliders"></i>
                </RouterLink>
                <button class="btn-primary-soft" title="Rename" @click="startRename(quiz)">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn-danger-soft" @click="delQuiz(quiz)">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
            <tr v-if="quizzes.length === 0">
              <td colspan="5" class="empty-row">No quizzes yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── Set Modal ──────────────────────────────────────────── -->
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
                {{ setModal.id ? 'Edit Set' : 'New Question Set' }}
              </DialogTitle>
              <button class="v-close" aria-label="Close" @click="closeSetModal">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            <div class="v-modal-body">
              <div v-if="setModal.loading" class="center-spin"><div class="spinner"></div></div>
              <form v-if="canGenerate" class="field" @submit.prevent="generateQuestions">
                <label class="f-label" for="generate-topic"
                  >Generate with Claude
                  <span class="f-hint">(only on this computer; check the answers)</span></label
                >
                <div class="img-field">
                  <input
                    id="generate-topic"
                    v-model="setModal.topic"
                    class="f-input"
                    maxlength="100"
                    placeholder="Topic, e.g. 90s movies"
                  />
                  <button
                    type="submit"
                    class="btn-ghost upload-btn"
                    :disabled="
                      !setModal.topic.trim() ||
                      setModal.generating ||
                      setModal.loading ||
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
              <div class="field">
                <label class="f-label"
                  >Set Name <span class="f-hint">(e.g. "Pokémon Round 1")</span></label
                >
                <input v-model="setModal.name" class="f-input" placeholder="Set name…" />
              </div>

              <div class="questions-slots">
                <div v-for="(q, idx) in setModal.questions" :key="idx" class="q-slot">
                  <div class="q-slot-label">
                    <span class="q-slot-pts">{{ (idx + 1) * 100 }} pts</span>
                  </div>
                  <div class="q-slot-fields">
                    <input
                      v-model="q.question"
                      class="f-input"
                      :placeholder="`Q${idx + 1} — question text (optional)`"
                    />
                    <div class="img-field">
                      <input
                        v-model="q.image"
                        class="f-input"
                        placeholder="Image URL (https://…) or upload"
                      />
                      <label class="btn-ghost upload-btn" :class="{ disabled: q.uploading }">
                        <span v-if="q.uploading" class="mini-spin"></span>
                        <i v-else class="bi bi-upload"></i>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          hidden
                          @change="onFile($event, q)"
                        />
                      </label>
                    </div>
                    <img v-if="q.image" :src="q.image" class="img-thumb" alt="" />
                    <input v-model="q.answer" class="f-input" :placeholder="`Answer *`" />
                  </div>
                </div>
              </div>

              <p v-if="!isSuperAdmin" class="submit-note">
                <i class="bi bi-info-circle"></i>
                Your set will be reviewed before it appears in quizzes.
              </p>
            </div>
            <div class="v-modal-foot" style="justify-content: flex-end; gap: 0.5rem">
              <button class="btn-ghost" @click="closeSetModal">Cancel</button>
              <button
                class="btn-gold"
                :disabled="
                  setModal.saving || setModal.loading || setModal.generating || !canSaveSet
                "
                @click="saveSet"
              >
                <span v-if="setModal.saving" class="mini-spin"></span>
                {{ isSuperAdmin ? 'Save' : 'Submit for Review' }}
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
import { ref, computed, reactive, onBeforeUnmount, onMounted, nextTick } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { db } from '../lib/db'
import { user, isSuperAdmin } from '../lib/auth'
import { askConfirm } from '../lib/confirm'
import { closeToast, notify, notifyError, notifyUndo } from '../lib/notify'
import { uploadImage } from '../lib/storage'
import { canGenerate, pickQuestions, requestQuestions } from '../lib/generate'

const route = useRoute()
const tab = ref(route.query.tab === 'quizzes' ? 'quizzes' : 'sets')
const loading = ref(true)
const allSets = ref([])
const quizzes = ref([])
const setSearch = ref('')

const renamingId = ref(null)
const renameVal = ref('')
const renameInput = ref(null)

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
  if (error) return notifyError(error, 'Could not update the set.')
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
const askDiscard = () =>
  askConfirm({
    title: 'Discard your changes?',
    text: 'What you changed here has not been saved.',
    action: 'Discard',
  })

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
function startRename(quiz) {
  renamingId.value = quiz.id
  renameVal.value = quiz.name
  nextTick(() => renameInput.value?.[0]?.focus())
}

async function saveRename(quiz) {
  const name = renameVal.value.trim()
  if (!name || name === quiz.name) {
    renamingId.value = null
    return
  }
  const { data, error } = await db
    .from('quizzes')
    .update({ name })
    .eq('id', quiz.id)
    .select('name')
    .single()
  if (error) return notifyError(error, 'Could not rename the quiz.')
  const idx = quizzes.value.findIndex((q) => q.id === quiz.id)
  if (idx !== -1) quizzes.value[idx] = { ...quizzes.value[idx], name: data.name }
  renamingId.value = null
}

async function delQuiz(quiz) {
  const title = `Delete quiz "${quiz.name}"?`
  const text = 'Its question sets are kept.'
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
  const title = 'Replace the questions in this set?'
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
    notifyError(e, 'Could not load the set.')
  } finally {
    if (run === generateRun) setModal.loading = false
  }
}

async function onFile(event, q) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  q.uploading = true
  try {
    q.image = await uploadImage(file)
  } catch (e) {
    notifyError(e, 'Upload failed.')
  } finally {
    q.uploading = false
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
    return notifyError(error, 'Could not save the set.')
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
  notify(isSuperAdmin.value ? 'Set saved.' : 'Set submitted for review.')
}

async function delSet(set) {
  const title = `Delete set "${set.name}"?`
  const text = 'Its questions are deleted too, and quizzes that use it lose this category.'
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
  if (setsRes.error) notifyError(setsRes.error, 'Could not load sets.')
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
.admin-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  letter-spacing: 0.08em;
  color: #fff;
  margin-bottom: 1.4rem;
}

.tabs {
  display: flex;
  gap: 0.4rem;
  border-bottom: 1px solid var(--border);
  margin-bottom: 1.4rem;
}
.tab {
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--muted);
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.5rem 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: -1px;
  transition: color 0.15s;
}
.tab:hover {
  color: #fff;
}
.tab-active {
  color: var(--gold) !important;
  border-bottom-color: var(--gold);
}
.tab-count {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 1px 8px;
  font-size: 0.7rem;
}
.tab-active .tab-count {
  background: rgba(245, 197, 24, 0.15);
  color: var(--gold);
}
.count-pending {
  background: rgba(239, 68, 68, 0.2) !important;
  color: #f87171 !important;
}

.section-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}
.center-spin {
  display: flex;
  justify-content: center;
  padding: 3rem;
}

/* Sets list */
.sets-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.set-row {
  background: #0d1230;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.85rem 1.1rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  transition: border-color 0.15s;
}
.set-row:hover {
  border-color: rgba(255, 255, 255, 0.12);
}

.set-row-main {
  flex: 1;
  min-width: 0;
}

.set-row-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.5rem;
}
.set-row-name {
  font-weight: 700;
  color: #fff;
  font-size: 0.95rem;
}

.set-row-answers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.answer-chip {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 0.75rem;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.chip-pts {
  color: var(--gold);
  font-weight: 700;
  font-size: 0.7rem;
}
.chip-img {
  color: #475569;
  text-decoration: none;
  font-size: 0.75rem;
}
.chip-img:hover {
  color: var(--blue);
}

.set-row-actions {
  display: flex;
  gap: 0.3rem;
  flex-shrink: 0;
}

.status-badge {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  border-radius: 20px;
  padding: 2px 8px;
  white-space: nowrap;
}
.status-approved {
  background: rgba(16, 185, 129, 0.15);
  color: var(--green);
  border: 1px solid rgba(16, 185, 129, 0.3);
}
.status-pending {
  background: rgba(245, 197, 24, 0.12);
  color: var(--gold);
  border: 1px solid rgba(245, 197, 24, 0.25);
}
.status-rejected {
  background: rgba(239, 68, 68, 0.12);
  color: #f87171;
  border: 1px solid rgba(239, 68, 68, 0.25);
}

.empty-row-full {
  text-align: center;
  color: var(--muted);
  padding: 3rem;
}
.empty-state {
  text-align: center;
  padding: 4rem;
  color: var(--muted);
}
.empty-state i {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 1rem;
}

.btn-approve {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 6px;
  color: var(--green);
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.3rem 0.7rem;
  cursor: pointer;
  transition: all 0.15s;
}
.btn-approve:hover {
  background: rgba(16, 185, 129, 0.25);
}

/* Quizzes table */
.table-wrap {
  overflow-x: auto;
  border-radius: 12px;
  border: 1px solid var(--border);
}
.admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}
.admin-table th {
  background: #0d1230;
  padding: 0.65rem 1rem;
  text-align: left;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}
.admin-table td {
  padding: 0.6rem 1rem;
  border-top: 1px solid var(--border);
  color: #cbd5e1;
  vertical-align: middle;
}
.admin-table tr:hover td {
  background: rgba(255, 255, 255, 0.025);
}
.td-id {
  color: var(--muted);
  font-size: 0.8rem;
}
.td-date {
  color: var(--muted);
  font-size: 0.8rem;
  white-space: nowrap;
}
.td-qcount {
  color: var(--gold);
  font-weight: 700;
  text-align: center;
}
.td-actions {
  display: flex;
  gap: 0.3rem;
}
.qv-name {
  font-weight: 600;
  color: #e2e8f0;
}
.inline-rename {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.empty-row {
  text-align: center;
  color: var(--muted);
  padding: 2rem !important;
}
.section-note {
  font-size: 0.85rem;
  color: var(--muted);
}
.link-gold {
  color: var(--gold);
  text-decoration: none;
}
.link-gold:hover {
  text-decoration: underline;
}

/* Set Modal */
.set-modal {
  width: min(640px, 95vw);
}

.questions-slots {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  margin-top: 0.5rem;
}

.q-slot {
  display: flex;
  gap: 0.8rem;
  align-items: flex-start;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.q-slot-label {
  width: 52px;
  flex-shrink: 0;
  padding-top: 0.5rem;
}
.q-slot-pts {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  color: var(--gold);
}

.q-slot-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.q-slot-fields .f-input {
  padding: 0.4rem 0.7rem;
  font-size: 0.84rem;
}

.submit-note {
  font-size: 0.8rem;
  color: var(--muted);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.5rem 0.8rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.modal-heading {
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
}
.field {
  margin-bottom: 0.8rem;
}
.f-hint {
  font-size: 0.75rem;
  color: var(--muted);
  font-weight: 400;
}

.mini-spin {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(0, 0, 0, 0.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  vertical-align: middle;
  margin-right: 4px;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.link-btn {
  background: none;
  border: none;
  color: var(--muted);
  font-size: 0.72rem;
  cursor: pointer;
}
.link-btn:hover {
  color: #fff;
}
.reject-reason {
  color: #f87171;
  font-size: 0.78rem;
  margin-bottom: 0.4rem;
}
.reject-reason span {
  color: var(--muted);
  margin-left: 0.4rem;
}
.img-field {
  display: flex;
  gap: 0.4rem;
}
.img-field .f-input {
  flex: 1;
}
.upload-btn {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 0 0.8rem;
}
.upload-btn.disabled {
  pointer-events: none;
  opacity: 0.6;
}
.img-thumb {
  max-height: 64px;
  max-width: 120px;
  object-fit: contain;
  border-radius: 6px;
  align-self: flex-start;
}
</style>
