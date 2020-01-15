<template>
  <div class="page">
    <h1 class="admin-title">{{ isSuperAdmin ? 'Admin Panel' : 'My Sets' }}</h1>

    <div class="tabs">
      <button :class="['tab', tab==='sets' && 'tab-active']" @click="tab='sets'">
        <i class="bi bi-collection"></i>
        {{ isSuperAdmin ? 'All Sets' : 'My Sets' }}
        <span class="tab-count">{{ sets.length }}</span>
      </button>
      <button v-if="isSuperAdmin" :class="['tab', tab==='approval' && 'tab-active']" @click="tab='approval'">
        <i class="bi bi-hourglass-split"></i> Approval Queue
        <span class="tab-count" :class="{ 'count-pending': pending.length > 0 }">{{ pending.length }}</span>
      </button>
      <button v-if="isSuperAdmin" :class="['tab', tab==='quizzes' && 'tab-active']" @click="tab='quizzes'">
        <i class="bi bi-collection-play"></i> Quizzes
        <span class="tab-count">{{ quizzes.length }}</span>
      </button>
    </div>

    <!-- ── SETS tab ───────────────────────────────────────────── -->
    <div v-if="tab==='sets'">
      <div class="section-bar">
        <input v-model="setSearch" class="f-input" placeholder="Search sets…" style="max-width:280px" />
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
            </div>
            <div class="set-row-answers">
              <span v-for="q in set.questions" :key="q.id" class="answer-chip">
                <span class="chip-pts">{{ q.position * 100 }}</span>
                {{ q.answer }}
              </span>
            </div>
          </div>
          <div class="set-row-actions">
            <button
              v-if="isSuperAdmin || set.status === 'pending'"
              class="btn-primary-soft" @click="openSetModal(set)" title="Edit"
            ><i class="bi bi-pencil"></i></button>
            <button class="btn-danger-soft" @click="delSet(set)" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
        <div v-if="filteredSets.length === 0" class="empty-row-full">No sets found.</div>
      </div>
    </div>

    <!-- ── APPROVAL QUEUE (super admin only) ─────────────────── -->
    <div v-if="tab==='approval' && isSuperAdmin">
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
            <button class="btn-danger-soft" @click="setStatus(set, 'rejected')">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── QUIZZES tab (super admin only) ────────────────────── -->
    <div v-if="tab==='quizzes' && isSuperAdmin">
      <div class="section-bar">
        <span class="section-note">To create a quiz go to <RouterLink to="/builder" class="link-gold">Create Quiz</RouterLink>.</span>
      </div>
      <div v-if="loading" class="center-spin"><div class="spinner"></div></div>
      <div v-else class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th style="width:50px">#</th>
              <th>Quiz Name</th>
              <th style="width:120px">Date</th>
              <th style="width:80px">Sets</th>
              <th style="width:100px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="quiz in quizzes" :key="quiz.id">
              <td class="td-id">{{ quiz.id }}</td>
              <td>
                <div v-if="renamingId === quiz.id" class="inline-rename">
                  <input v-model="renameVal" class="f-input" style="padding:.3rem .6rem;font-size:.85rem"
                    @keyup.enter="saveRename(quiz)" @keyup.escape="renamingId = null"
                    ref="renameInput" autofocus />
                  <button class="btn-gold" style="padding:.3rem .7rem;font-size:.8rem" @click="saveRename(quiz)">Save</button>
                  <button class="btn-ghost" style="padding:.3rem .7rem;font-size:.8rem" @click="renamingId = null">Cancel</button>
                </div>
                <span v-else class="qv-name">{{ quiz.name }}</span>
              </td>
              <td class="td-date">{{ formatDate(quiz.date) }}</td>
              <td class="td-qcount">{{ quiz.setCount }}</td>
              <td class="td-actions">
                <button class="btn-primary-soft" @click="startRename(quiz)"><i class="bi bi-pencil"></i></button>
                <button class="btn-danger-soft" @click="delQuiz(quiz)"><i class="bi bi-trash"></i></button>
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
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="setModal.show" class="v-modal-bg" @click.self="setModal.show=false">
          <div class="v-modal set-modal">
            <div class="v-modal-head">
              <h3 class="modal-heading">{{ setModal.id ? 'Edit Set' : 'New Question Set' }}</h3>
              <button class="v-close" @click="setModal.show=false"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="v-modal-body">
              <div class="field">
                <label class="f-label">Set Name <span class="f-hint">(e.g. "Pokémon Round 1")</span></label>
                <input v-model="setModal.name" class="f-input" placeholder="Set name…" />
              </div>

              <div class="questions-slots">
                <div
                  v-for="(q, idx) in setModal.questions"
                  :key="idx"
                  class="q-slot"
                >
                  <div class="q-slot-label">
                    <span class="q-slot-pts">{{ (idx + 1) * 100 }} pts</span>
                  </div>
                  <div class="q-slot-fields">
                    <input v-model="q.question" class="f-input" :placeholder="`Q${idx+1} — question text (optional)`" />
                    <input v-model="q.image"    class="f-input" placeholder="Image URL (https://…)" />
                    <input v-model="q.answer"   class="f-input" :placeholder="`Answer *`" />
                  </div>
                </div>
              </div>

              <p v-if="!isSuperAdmin && !setModal.id" class="submit-note">
                <i class="bi bi-info-circle"></i>
                Your set will be reviewed before it appears in quizzes.
              </p>
            </div>
            <div class="v-modal-foot" style="justify-content:flex-end;gap:.5rem">
              <button class="btn-ghost" @click="setModal.show=false">Cancel</button>
              <button class="btn-gold" :disabled="setModal.saving || !canSaveSet" @click="saveSet">
                <span v-if="setModal.saving" class="mini-spin"></span>
                {{ isSuperAdmin ? 'Save' : 'Submit for Review' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, nextTick } from 'vue'
import { supabase } from '../lib/supabase'
import { user, isSuperAdmin } from '../lib/auth'

const tab      = ref('sets')
const loading  = ref(true)
const allSets  = ref([])
const quizzes  = ref([])
const setSearch = ref('')

const renamingId  = ref(null)
const renameVal   = ref('')
const renameInput = ref(null)

// sets visible to current user
const sets = computed(() =>
  isSuperAdmin.value
    ? allSets.value
    : allSets.value.filter(s => s.created_by === user.value?.id)
)

const pending = computed(() => allSets.value.filter(s => s.status === 'pending'))

const filteredSets = computed(() => {
  const s = setSearch.value.toLowerCase()
  return s ? sets.value.filter(set => set.name.toLowerCase().includes(s)) : sets.value
})

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// ── Approval ────────────────────────────────────────────────────
async function setStatus(set, status) {
  await supabase.from('sets').update({ status }).eq('id', set.id)
  const idx = allSets.value.findIndex(s => s.id === set.id)
  if (idx !== -1) allSets.value[idx] = { ...allSets.value[idx], status }
}

// ── Quizzes ─────────────────────────────────────────────────────
function startRename(quiz) {
  renamingId.value = quiz.id
  renameVal.value  = quiz.name
  nextTick(() => renameInput.value?.[0]?.focus())
}

async function saveRename(quiz) {
  const name = renameVal.value.trim()
  if (!name || name === quiz.name) { renamingId.value = null; return }
  const { data } = await supabase.from('quizzes').update({ name }).eq('id', quiz.id).select().single()
  if (data) {
    const idx = quizzes.value.findIndex(q => q.id === quiz.id)
    if (idx !== -1) quizzes.value[idx] = { ...quizzes.value[idx], name: data.name }
  }
  renamingId.value = null
}

async function delQuiz(quiz) {
  if (!confirm(`Delete quiz "${quiz.name}"? This cannot be undone.`)) return
  await supabase.from('quiz_sets').delete().eq('quiz_id', quiz.id)
  await supabase.from('quizzes').delete().eq('id', quiz.id)
  quizzes.value = quizzes.value.filter(q => q.id !== quiz.id)
}

// ── Set Modal ────────────────────────────────────────────────────
function emptyQuestions() {
  return Array.from({ length: 5 }, () => ({ question: '', image: '', answer: '' }))
}

const setModal = reactive({
  show: false, id: null, name: '',
  questions: emptyQuestions(),
  saving: false,
})

const canSaveSet = computed(() =>
  setModal.name.trim() &&
  setModal.questions.every(q => q.answer.trim())
)

function openSetModal(set = null) {
  setModal.id      = set?.id ?? null
  setModal.name    = set?.name ?? ''
  setModal.saving  = false
  setModal.questions = set
    ? Array.from({ length: 5 }, (_, i) => {
        const q = set.questions.find(q => q.position === i + 1)
        return { question: q?.question ?? '', image: q?.image ?? '', answer: q?.answer ?? '' }
      })
    : emptyQuestions()
  setModal.show = true
}

async function saveSet() {
  if (!canSaveSet.value) return
  setModal.saving = true

  const setPayload = {
    name:       setModal.name.trim(),
    created_by: user.value.id,
    status:     isSuperAdmin.value ? 'approved' : 'pending',
  }

  let setId = setModal.id

  if (setId) {
    // Update existing set (only allowed if pending or super_admin — RLS enforces this)
    await supabase.from('sets').update({ name: setModal.name.trim() }).eq('id', setId)
    // Delete old questions and reinsert
    await supabase.from('questions').delete().eq('set_id', setId)
  } else {
    const { data } = await supabase.from('sets').insert(setPayload).select().single()
    if (!data) { setModal.saving = false; return }
    setId = data.id
  }

  const qRows = setModal.questions.map((q, i) => ({
    set_id:   setId,
    position: i + 1,
    question: q.question.trim() || null,
    image:    q.image.trim()    || null,
    answer:   q.answer.trim(),
  }))
  await supabase.from('questions').insert(qRows)

  // Refresh local list
  const { data: updated } = await supabase
    .from('sets').select('*').eq('id', setId).single()
  const { data: updatedQ } = await supabase
    .from('questions').select('*').eq('set_id', setId).order('position')

  const full = { ...updated, questions: updatedQ || [] }
  const idx  = allSets.value.findIndex(s => s.id === setId)
  if (idx !== -1) allSets.value[idx] = full
  else allSets.value.unshift(full)

  setModal.saving = false
  setModal.show   = false
}

async function delSet(set) {
  if (!confirm(`Delete set "${set.name}"? This cannot be undone.`)) return
  await supabase.from('sets').delete().eq('id', set.id)
  allSets.value = allSets.value.filter(s => s.id !== set.id)
}

// ── Load ────────────────────────────────────────────────────────
onMounted(async () => {
  const setsQuery = isSuperAdmin.value
    ? supabase.from('sets').select('*').order('created_at', { ascending: false })
    : supabase.from('sets').select('*').eq('created_by', user.value.id).order('created_at', { ascending: false })

  const promises = [setsQuery, supabase.from('questions').select('*').order('position')]
  if (isSuperAdmin.value) {
    promises.push(
      supabase.from('quizzes').select('*').order('date', { ascending: false }),
      supabase.from('quiz_sets').select('quiz_id'),
    )
  }

  const results = await Promise.all(promises)
  const [{ data: setsData }, { data: qData }] = results

  const qMap = {}
  for (const q of (qData || [])) {
    if (!qMap[q.set_id]) qMap[q.set_id] = []
    qMap[q.set_id].push(q)
  }
  allSets.value = (setsData || []).map(s => ({ ...s, questions: qMap[s.id] ?? [] }))

  if (isSuperAdmin.value) {
    const { data: quizData } = results[2]
    const { data: qqData }   = results[3]
    const countMap = (qqData || []).reduce((acc, r) => {
      acc[r.quiz_id] = (acc[r.quiz_id] || 0) + 1; return acc
    }, {})
    quizzes.value = (quizData || []).map(q => ({ ...q, setCount: countMap[q.id] ?? 0 }))
  }

  loading.value = false
})
</script>

<style scoped>
.admin-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  letter-spacing: .08em;
  color: #fff;
  margin-bottom: 1.4rem;
}

.tabs { display: flex; gap: .4rem; border-bottom: 1px solid var(--border); margin-bottom: 1.4rem; }
.tab {
  background: none; border: none; border-bottom: 2px solid transparent;
  color: var(--muted); font-size: .85rem; font-weight: 600;
  padding: .5rem 1rem; cursor: pointer;
  display: flex; align-items: center; gap: .4rem;
  margin-bottom: -1px; transition: color .15s;
}
.tab:hover { color: #fff; }
.tab-active { color: var(--gold) !important; border-bottom-color: var(--gold); }
.tab-count { background: rgba(255,255,255,.08); border-radius: 20px; padding: 1px 8px; font-size: .7rem; }
.tab-active .tab-count { background: rgba(245,197,24,.15); color: var(--gold); }
.count-pending { background: rgba(239,68,68,.2) !important; color: #f87171 !important; }

.section-bar { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; margin-bottom: 1rem; }
.center-spin { display: flex; justify-content: center; padding: 3rem; }

/* Sets list */
.sets-list { display: flex; flex-direction: column; gap: .6rem; }

.set-row {
  background: #0d1230;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: .85rem 1.1rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  transition: border-color .15s;
}
.set-row:hover { border-color: rgba(255,255,255,.12); }

.set-row-main { flex: 1; min-width: 0; }

.set-row-info { display: flex; align-items: center; gap: .6rem; margin-bottom: .5rem; }
.set-row-name { font-weight: 700; color: #fff; font-size: .95rem; }

.set-row-answers {
  display: flex;
  flex-wrap: wrap;
  gap: .35rem;
}

.answer-chip {
  background: rgba(255,255,255,.05);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: .75rem;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: .35rem;
}
.chip-pts { color: var(--gold); font-weight: 700; font-size: .7rem; }
.chip-img { color: #475569; text-decoration: none; font-size: .75rem; }
.chip-img:hover { color: var(--blue); }

.set-row-actions { display: flex; gap: .3rem; flex-shrink: 0; }

.status-badge {
  font-size: .68rem; font-weight: 700; text-transform: uppercase;
  letter-spacing: .07em; border-radius: 20px; padding: 2px 8px; white-space: nowrap;
}
.status-approved { background: rgba(16,185,129,.15); color: var(--green); border: 1px solid rgba(16,185,129,.3); }
.status-pending  { background: rgba(245,197,24,.12);  color: var(--gold);  border: 1px solid rgba(245,197,24,.25); }
.status-rejected { background: rgba(239,68,68,.12);   color: #f87171;      border: 1px solid rgba(239,68,68,.25); }

.empty-row-full { text-align: center; color: var(--muted); padding: 3rem; }
.empty-state { text-align: center; padding: 4rem; color: var(--muted); }
.empty-state i { font-size: 2.5rem; display: block; margin-bottom: 1rem; }

.btn-approve {
  display: flex; align-items: center; gap: .3rem;
  background: rgba(16,185,129,.15); border: 1px solid rgba(16,185,129,.3);
  border-radius: 6px; color: var(--green); font-size: .78rem; font-weight: 600;
  padding: .3rem .7rem; cursor: pointer; transition: all .15s;
}
.btn-approve:hover { background: rgba(16,185,129,.25); }

/* Quizzes table */
.table-wrap { overflow-x: auto; border-radius: 12px; border: 1px solid var(--border); }
.admin-table { width: 100%; border-collapse: collapse; font-size: .84rem; }
.admin-table th { background: #0d1230; padding: .65rem 1rem; text-align: left; font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
.admin-table td { padding: .6rem 1rem; border-top: 1px solid var(--border); color: #cbd5e1; vertical-align: middle; }
.admin-table tr:hover td { background: rgba(255,255,255,.025); }
.td-id    { color: var(--muted); font-size: .8rem; }
.td-date  { color: var(--muted); font-size: .8rem; white-space: nowrap; }
.td-qcount { color: var(--gold); font-weight: 700; text-align: center; }
.td-actions { display: flex; gap: .3rem; }
.qv-name { font-weight: 600; color: #e2e8f0; }
.inline-rename { display: flex; align-items: center; gap: .4rem; }
.empty-row { text-align: center; color: var(--muted); padding: 2rem !important; }
.section-note { font-size: .85rem; color: var(--muted); }
.link-gold { color: var(--gold); text-decoration: none; }
.link-gold:hover { text-decoration: underline; }

/* Set Modal */
.set-modal { width: min(640px, 95vw); }

.questions-slots { display: flex; flex-direction: column; gap: .8rem; margin-top: .5rem; }

.q-slot {
  display: flex;
  gap: .8rem;
  align-items: flex-start;
  padding: .75rem;
  background: rgba(255,255,255,.03);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.q-slot-label { width: 52px; flex-shrink: 0; padding-top: .5rem; }
.q-slot-pts { font-family: 'Bebas Neue', sans-serif; font-size: 1.1rem; color: var(--gold); }

.q-slot-fields { flex: 1; display: flex; flex-direction: column; gap: .4rem; }
.q-slot-fields .f-input { padding: .4rem .7rem; font-size: .84rem; }

.submit-note {
  font-size: .8rem; color: var(--muted);
  background: rgba(255,255,255,.04); border: 1px solid var(--border);
  border-radius: 8px; padding: .5rem .8rem;
  display: flex; align-items: center; gap: .5rem;
  margin-top: .5rem;
}

.modal-heading { font-size: 1.1rem; font-weight: 700; color: #fff; }
.field { margin-bottom: .8rem; }
.f-hint { font-size: .75rem; color: var(--muted); font-weight: 400; }

.mini-spin {
  display: inline-block; width: 12px; height: 12px;
  border: 2px solid rgba(0,0,0,.3); border-top-color: #000;
  border-radius: 50%; animation: spin .6s linear infinite;
  vertical-align: middle; margin-right: 4px;
}
@keyframes spin { to { transform: rotate(360deg); } }

.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
