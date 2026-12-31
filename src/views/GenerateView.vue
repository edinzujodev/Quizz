<template>
  <div class="page">
    <div class="gen-head">
      <h1 class="gen-title">Generate Quiz</h1>
      <button v-if="draft.categories.length" class="btn-ghost" :disabled="saving" @click="reset">
        <i class="bi bi-arrow-counterclockwise"></i> Start over
      </button>
    </div>

    <p v-if="!isSuperAdmin" class="note">
      Only super admins can generate quizzes, because a quiz can only use approved sets.
    </p>

    <template v-else>
      <!-- ── 1. Theme ─────────────────────────────────────────── -->
      <form class="gen-form" @submit.prevent="suggest">
        <div class="field">
          <label class="f-label" for="gen-name">Quiz name</label>
          <input
            id="gen-name"
            v-model="draft.name"
            class="f-input"
            maxlength="100"
            placeholder="Friday night quiz"
          />
        </div>
        <div class="field">
          <label class="f-label" for="gen-theme">Theme (shown on quiz list)</label>
          <input
            id="gen-theme"
            v-model="draft.theme"
            class="f-input"
            maxlength="200"
            placeholder="General mix"
          />
        </div>
        <div class="field">
          <label class="f-label" for="gen-language">Language</label>
          <select id="gen-language" v-model="draft.language" class="f-input">
            <option value="Bosnian">Bosanski</option>
            <option value="English">English</option>
          </select>
        </div>
        <div class="field">
          <label class="f-label" for="gen-difficulty">Difficulty</label>
          <select id="gen-difficulty" v-model="draft.difficulty" class="f-input">
            <option value="easy">Easy</option>
            <option value="mixed">Mixed</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <IconPicker v-if="draft.theme.trim()" v-model="draft.icon" class="gen-icons" />
        <button v-if="!draft.categories.length" class="btn-gold" :disabled="planning">
          <span v-if="planning" class="mini-spin"></span>
          {{ planning ? 'Thinking…' : 'Suggest categories' }}
        </button>
      </form>

      <!-- ── 2. Categories and questions ──────────────────────── -->
      <template v-if="draft.categories.length">
        <p class="note">
          Rename, swap or remove categories, then find the pictures. Check every answer before you
          save.
        </p>

        <section v-for="cat in draft.categories" :key="cat.key" class="cat">
          <div class="cat-head">
            <input
              v-model="cat.name"
              class="f-input cat-name"
              maxlength="100"
              aria-label="Category name"
            />
            <input
              v-model="cat.topic"
              class="f-input cat-topic"
              maxlength="200"
              aria-label="What the questions are about"
            />
            <button class="btn-ghost" :disabled="isBusy(cat)" @click="fill(cat, true)">
              <span v-if="cat.status === 'filling'" class="mini-spin light"></span>
              <i v-else class="bi bi-stars"></i>
              {{ cat.status === 'filling' ? 'Finding…' : hasContent(cat) ? 'Redo' : 'Fill' }}
            </button>
            <button
              class="btn-ghost"
              title="Suggest a different category"
              aria-label="Suggest a different category"
              :disabled="isBusy(cat)"
              @click="swap(cat)"
            >
              <span v-if="cat.status === 'swapping'" class="mini-spin light"></span>
              <i v-else class="bi bi-shuffle"></i>
            </button>
            <button
              class="btn-ghost"
              title="Remove category"
              aria-label="Remove category"
              :disabled="isBusy(cat)"
              @click="remove(cat)"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
          <p v-if="cat.error" class="cat-error" role="alert">{{ cat.error }}</p>

          <div v-if="hasContent(cat)" class="cat-board">
            <div v-for="(q, i) in cat.questions" :key="i" class="tile">
              <div class="tile-head">
                <span class="tile-pts">{{ (i + 1) * 100 }}</span>
                <span>
                  <label class="link-btn">
                    <i class="bi bi-upload"></i> Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      hidden
                      @change="upload($event, cat, q)"
                    />
                  </label>
                  <button class="link-btn" :disabled="isBusy(cat)" @click="replace(cat, i)">
                    <i class="bi bi-arrow-repeat"></i> Replace
                  </button>
                </span>
              </div>
              <a v-if="q.image" :href="q.image" target="_blank" rel="noopener" class="tile-img">
                <img :src="q.image" alt="" loading="lazy" />
              </a>
              <div v-else class="tile-img tile-empty"><i class="bi bi-image"></i></div>
              <textarea
                v-model="q.question"
                class="f-input"
                rows="2"
                maxlength="500"
                placeholder="Question"
                aria-label="Question"
              ></textarea>
              <input
                v-model="q.answer"
                class="f-input"
                maxlength="500"
                placeholder="Answer *"
                aria-label="Answer"
              />
            </div>
          </div>
        </section>

        <div class="gen-actions">
          <button
            v-if="draft.categories.length < MAX_CATEGORIES"
            class="btn-ghost"
            :disabled="saving"
            @click="draft.categories.push(newCategory())"
          >
            <i class="bi bi-plus-lg"></i> Add category
          </button>
          <button
            v-if="unfilled.length"
            class="btn-gold"
            :disabled="anyBusy || saving"
            @click="fillAll"
          >
            <span v-if="anyBusy" class="mini-spin"></span>
            {{ anyBusy ? 'Finding pictures…' : 'Find pictures' }}
          </button>
          <button v-else class="btn-gold" :disabled="!canSave" @click="save">
            <span v-if="saving" class="mini-spin"></span> Save and play
          </button>
        </div>
        <p v-if="!unfilled.length && !canSave && !saving && !anyBusy" class="note align-right">
          To save, add a quiz name and make sure every category has a name and every question a
          picture and an answer.
        </p>
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { db } from '../lib/db'
import { isSuperAdmin } from '../lib/auth'
import { askConfirm } from '../lib/confirm'
import { DEFAULT_ICON, saveTheme } from '../lib/quizTheme'
import IconPicker from '../components/IconPicker.vue'
import { notify, notifyError } from '../lib/notify'
import { uploadImage } from '../lib/storage'
import { pickQuestions, requestCategories, requestQuestions } from '../lib/generate'

const MAX_CATEGORIES = 8
const DRAFT_KEY = 'quiz-draft'
const router = useRouter()

const emptyQuestion = () => ({ question: '', answer: '', image: '' })
const newCategory = ({ name = '', topic = '' } = {}) => ({
  key: crypto.randomUUID(),
  setId: null, // filled in once saved, so a retry updates it instead of adding a copy
  name,
  topic,
  status: '',
  error: '',
  questions: Array.from({ length: 5 }, emptyQuestion),
  spares: [],
})
const emptyDraft = () => ({
  quizId: null,
  name: '',
  theme: '',
  icon: DEFAULT_ICON,
  language: 'Bosnian',
  difficulty: 'mixed',
  categories: [],
})

// The draft survives a refresh, because filling a board takes a few minutes.
function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY))
    saved?.categories.forEach((cat) => (cat.status = ''))
    return { ...emptyDraft(), ...saved }
  } catch {
    return emptyDraft()
  }
}
const draft = reactive(loadDraft())
watch(draft, () => {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // storage is full or blocked: the page still works, only without a saved draft
  }
})

const planning = ref(false)
const saving = ref(false)

const isBusy = (cat) => saving.value || Boolean(cat.status)
const hasContent = (cat) => cat.questions.some((q) => q.question || q.answer || q.image)
const anyBusy = computed(() => draft.categories.some((cat) => cat.status))
const unfilled = computed(() => draft.categories.filter((cat) => !hasContent(cat)))
const canSave = computed(
  () =>
    !saving.value &&
    !anyBusy.value &&
    draft.name.trim() &&
    draft.categories.length > 0 &&
    draft.categories.every(
      (cat) => cat.name.trim() && cat.questions.every((q) => q.answer.trim() && q.image)
    )
)

const usedAnswers = () =>
  draft.categories.flatMap((cat) => cat.questions.map((q) => q.answer).filter(Boolean))
const options = () => ({ language: draft.language, difficulty: draft.difficulty })

// Asks first if the category has questions that would be lost.
async function mayReplace(cat, title, action) {
  if (!hasContent(cat)) return true
  // it may have started loading while the window was open
  return (await askConfirm({ title, action })) && !isBusy(cat)
}

async function reset() {
  const title = 'Throw away this draft and start over?'
  if (!(await askConfirm({ title, action: 'Start over' }))) return
  Object.assign(draft, emptyDraft())
}

// ── Categories ──────────────────────────────────────────────────
async function suggest() {
  if (planning.value || draft.categories.length) return
  planning.value = true
  try {
    const found = await requestCategories({ ...options(), theme: draft.theme, count: 5 })
    draft.categories = found.map(newCategory)
  } catch (e) {
    notifyError(e)
  } finally {
    planning.value = false
  }
}

async function swap(cat) {
  if (!(await mayReplace(cat, `Replace "${cat.name}" and its questions?`, 'Replace'))) return
  cat.status = 'swapping'
  cat.error = ''
  try {
    const avoid = draft.categories.map((c) => c.name).filter(Boolean)
    const [next] = await requestCategories({ ...options(), theme: draft.theme, avoid, count: 1 })
    if (next) Object.assign(cat, newCategory(next), { key: cat.key, setId: cat.setId })
  } catch (e) {
    cat.error = e.message
  } finally {
    cat.status = ''
  }
}

async function remove(cat) {
  if (!(await mayReplace(cat, `Remove "${cat.name}" and its questions?`, 'Remove'))) return
  draft.categories = draft.categories.filter((c) => c.key !== cat.key)
}

// ── Questions ───────────────────────────────────────────────────
const fetchPool = (cat) =>
  requestQuestions({
    ...options(),
    topic: [cat.name, cat.topic]
      .filter((part) => part.trim())
      .join(': ')
      .slice(0, 200),
    avoid: usedAnswers().slice(0, 100),
  })

async function fill(cat, ask = false) {
  if (!cat.name.trim() && !cat.topic.trim()) {
    cat.error = 'Enter a name or a topic first.'
    return
  }
  const title = `Replace all questions in "${cat.name}"?`
  if (ask && !(await mayReplace(cat, title, 'Replace'))) return
  cat.status = 'filling'
  cat.error = ''
  try {
    let result = pickQuestions(await fetchPool(cat), 5, usedAnswers())
    const questions = result.picked
    if (questions.length < 5) {
      // some pictures were rejected, so ask once more for the missing ones
      const used = [...usedAnswers(), ...questions.map((q) => q.answer)]
      const more = await fetchPool(cat).catch(() => [])
      result = pickQuestions(more, 5 - questions.length, used)
      questions.push(...result.picked)
    }
    if (!questions.length) throw new Error('No suitable pictures found. Try another topic.')
    cat.questions = Array.from({ length: 5 }, (_, i) => questions[i] ?? emptyQuestion())
    cat.spares = result.spares
    if (questions.length < 5) {
      cat.error = `Only ${questions.length} of 5 had a good picture. Click Replace on the empty ones.`
    }
  } catch (e) {
    cat.error = e.message
  } finally {
    cat.status = ''
  }
}

// Two at a time: faster than one by one, without starting too many Claude sessions.
async function fillAll() {
  const queue = [...unfilled.value]
  const worker = async () => {
    while (queue.length) await fill(queue.shift())
  }
  await Promise.all([worker(), worker()])
}

async function replace(cat, index) {
  cat.error = ''
  let result = pickQuestions(cat.spares, 1, usedAnswers())
  if (!result.picked.length) {
    cat.status = 'filling'
    try {
      result = pickQuestions(await fetchPool(cat), 1, usedAnswers())
      if (!result.picked.length) throw new Error('Nothing new found. Try again.')
    } catch (e) {
      cat.error = e.message
      return
    } finally {
      cat.status = ''
    }
  }
  cat.questions[index] = result.picked[0]
  cat.spares = result.spares
}

async function upload(event, cat, q) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file || isBusy(cat)) return
  cat.status = 'uploading'
  try {
    q.image = await uploadImage(file)
  } catch (e) {
    notifyError(e, 'Upload failed.')
  } finally {
    cat.status = ''
  }
}

// ── Save ────────────────────────────────────────────────────────
async function save() {
  if (!canSave.value) return
  saving.value = true
  try {
    for (const cat of draft.categories) {
      const { data, error } = await db.rpc('save_set', {
        p_set_id: cat.setId,
        p_name: cat.name.trim(),
        p_questions: cat.questions.map(({ question, image, answer }) => ({
          question,
          image,
          answer,
        })),
      })
      if (error) throw error
      cat.setId = data
    }
    const { data: quizId, error } = await db.rpc('save_quiz', {
      p_quiz_id: draft.quizId,
      p_name: draft.name.trim(),
      p_set_ids: draft.categories.map((cat) => cat.setId),
    })
    if (error) throw error
    const themeSaved = await saveTheme(quizId, draft.theme, draft.icon)
    Object.assign(draft, emptyDraft())
    if (themeSaved) notify('Quiz saved. Have fun!')
    router.push(`/game/${quizId}`)
  } catch (e) {
    notifyError(e, 'Could not save the quiz. Your draft is still here, so you can try again.')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.gen-head,
.gen-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}
.gen-actions {
  justify-content: flex-end;
  margin-top: 1.2rem;
}
.gen-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  letter-spacing: 0.06em;
  color: #fff;
}
.gen-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  align-items: end;
  margin: 1rem 0;
}
select.f-input option {
  color: #000;
}
.note {
  color: #94a3b8;
  font-size: 0.85rem;
  margin: 0.8rem 0;
}
.align-right {
  text-align: right;
}
.cat {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.cat-head {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.cat-head button {
  white-space: nowrap;
}
.cat-head button:disabled,
.link-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.gen-icons {
  grid-column: 1 / -1;
}
.cat-name {
  flex: 1 1 180px;
  font-weight: 700;
}
.cat-topic {
  flex: 3 1 260px;
}
.cat-error {
  color: #fca5a5;
  font-size: 0.85rem;
  margin: 0.6rem 0 0;
}
.cat-board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 0.8rem;
  margin-top: 1rem;
}
.tile {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.tile .f-input {
  font-size: 0.82rem;
  resize: vertical;
}
.tile-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.tile-pts {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  color: var(--gold);
}
.tile-img {
  height: 130px;
  border-radius: 8px;
  overflow: hidden;
  background: #1e293b;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tile-img img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.tile-empty {
  font-size: 2rem;
  color: #475569;
}
.link-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 0.75rem;
  cursor: pointer;
  padding: 0 0 0 0.6rem;
}
.link-btn:hover {
  color: #fff;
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
.mini-spin.light {
  border-color: rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
