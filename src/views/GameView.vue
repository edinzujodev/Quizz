<template>
  <div class="game">
    <!-- ── Scoreboard ──────────────────────────────────────────── -->
    <div class="scores">
      <div class="team team-blue">
        <div class="team-left">
          <input
            v-model="names.t1"
            class="team-label team-name"
            maxlength="20"
            :aria-label="t.teamNameLabel.t1"
          />
          <div class="team-score">{{ scores.t1.toLocaleString() }}</div>
          <div class="score-btns">
            <button @click="adjustScore('t1', -100)">−100</button>
            <button @click="adjustScore('t1', +100)">+100</button>
          </div>
        </div>
        <div class="powerups">
          <button
            v-for="(pu, key) in t.powerups"
            :key="'a' + key"
            class="pu"
            :class="puClass('t1', key)"
            :aria-describedby="`hint-t1-${key}`"
            @click="togglePowerup('t1', key)"
          >
            {{ pu.label }}
            <span :id="`hint-t1-${key}`" class="pu-hint" role="tooltip">{{ pu.hint }}</span>
          </button>
        </div>
      </div>

      <div class="board-title">
        <div v-if="quizName" class="quiz-name">{{ quizName }}</div>
        <div
          v-else-if="loading"
          class="spinner"
          style="width: 24px; height: 24px; border-width: 2px"
        ></div>
        <div v-if="quizName" class="game-tools">
          <select v-model.number="timerSeconds" class="tool-select" :title="t.timerHint">
            <option v-for="seconds in TIMER_OPTIONS" :key="seconds" :value="seconds">
              {{ seconds ? t.timer(seconds) : t.noTimer }}
            </option>
          </select>
          <select
            :value="language ?? 'en'"
            class="tool-select"
            :title="t.language"
            :aria-label="t.language"
            @change="setLanguage($event.target.value)"
          >
            <option v-for="l in LANGUAGES" :key="l.code" :value="l.code">
              {{ l.code.toUpperCase() }}
            </option>
          </select>
          <button class="tool-btn" :title="t.reset" @click="resetGame">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>

      <div class="team team-red">
        <div class="powerups">
          <button
            v-for="(pu, key) in t.powerups"
            :key="'b' + key"
            class="pu"
            :class="puClass('t2', key)"
            :aria-describedby="`hint-t2-${key}`"
            @click="togglePowerup('t2', key)"
          >
            {{ pu.label }}
            <span :id="`hint-t2-${key}`" class="pu-hint" role="tooltip">{{ pu.hint }}</span>
          </button>
        </div>
        <div class="team-right">
          <input
            v-model="names.t2"
            class="team-label team-name"
            maxlength="20"
            :aria-label="t.teamNameLabel.t2"
          />
          <div class="team-score">{{ scores.t2.toLocaleString() }}</div>
          <div class="score-btns">
            <button @click="adjustScore('t2', -100)">−100</button>
            <button @click="adjustScore('t2', +100)">+100</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Jeopardy Board ──────────────────────────────────────── -->
    <div class="board-wrap">
      <div v-if="loading" class="board-loading">
        <div class="spinner"></div>
        <p>{{ t.loading }}</p>
      </div>

      <div v-else-if="notFound" class="board-loading">
        <i class="bi bi-question-circle" style="font-size: 3rem"></i>
        <h2>{{ t.notFound }}</h2>
        <RouterLink to="/" class="link-gold">{{ t.back }}</RouterLink>
      </div>

      <div v-else-if="loadError" class="board-loading">
        <i class="bi bi-exclamation-triangle" style="font-size: 3rem"></i>
        <h2>{{ t.loadError }}</h2>
        <p>{{ loadError }}</p>
      </div>

      <div v-else-if="sets.length === 0" class="board-loading">
        <i class="bi bi-collection" style="font-size: 3rem"></i>
        <h2>{{ t.noSets }}</h2>
        <p v-if="unavailable">
          {{ t.unavailable(unavailable) }}
        </p>
      </div>

      <template v-else>
        <div v-if="unavailable" class="notice">
          <i class="bi bi-info-circle"></i>
          {{ t.unavailable(unavailable) }}
        </div>
        <div class="board" :style="{ '--cols': sets.length }">
          <!-- Set name headers -->
          <div v-for="set in sets" :key="'h' + set.id" class="cell cat-header">
            {{ set.name }}
          </div>

          <!-- 5 rows: 100–500 pts -->
          <template v-for="pos in 5" :key="'r' + pos">
            <div
              v-for="set in sets"
              :key="`${set.id}-${pos}`"
              class="cell cell-q"
              :class="cellClass(set.id, pos)"
              @click="openQ(set.id, pos)"
            >
              <template v-if="getQ(set.id, pos)">
                <template v-if="!questionStates[getQ(set.id, pos).id]">
                  <span class="pts-val">{{ pos * 100 }}</span>
                </template>
                <template v-else-if="questionStates[getQ(set.id, pos).id] === 't1'">
                  <i class="bi bi-check-lg check-t1"></i>
                </template>
                <template v-else-if="questionStates[getQ(set.id, pos).id] === 't2'">
                  <i class="bi bi-check-lg check-t2"></i>
                </template>
                <template v-else>
                  <i class="bi bi-x-lg check-wrong"></i>
                </template>
              </template>
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- ── Question Modal ─────────────────────────────────────── -->
    <Teleport to="body">
      <!-- ── Language choice, shown before a new game ─────────── -->
      <div v-if="askLanguage" class="v-modal-bg img-backdrop">
        <div class="results-modal" role="dialog" aria-modal="true" aria-labelledby="language-title">
          <div class="results-label">{{ quizName }}</div>
          <h2 id="language-title" class="language-title">Odaberi jezik / Choose language</h2>
          <div class="results-actions">
            <button
              v-for="l in LANGUAGES"
              :key="l.code"
              class="btn-gold language-btn"
              :lang="l.code"
              @click="setLanguage(l.code)"
            >
              {{ l.name }}
            </button>
          </div>
        </div>
      </div>

      <Transition name="fade">
        <div v-if="showQ" class="v-modal-bg img-backdrop" @click.self="closeAll">
          <div class="img-modal">
            <div class="img-modal-bar">
              <div class="img-modal-meta">
                <span class="modal-cat">{{ active?.setName }}</span>
                <span class="modal-pts-pill">{{ t.points(active?.position * 100) }}</span>
                <span v-if="active?.question" class="modal-hint">{{ active.question }}</span>
              </div>
              <span v-if="timerSeconds" class="timer" :class="{ 'timer-low': timeLeft <= 5 }">
                <i class="bi bi-stopwatch"></i> {{ formatClock(timeLeft) }}
              </span>
              <button class="v-close" @click="closeAll"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="img-area">
              <img
                v-if="active?.image"
                :src="active.image"
                class="main-img"
                :alt="t.questionImage"
              />
              <div v-else class="no-img">
                <i class="bi bi-image" style="font-size: 3rem; color: #334155"></i>
                <p class="q-text-only">{{ active?.question }}</p>
              </div>
            </div>
            <div class="img-modal-foot">
              <button class="reveal-btn" @click="reveal">
                {{ t.reveal }} <kbd>{{ t.space }}</kbd> <i class="bi bi-eye-fill"></i>
              </button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- ── Answer Modal ───────────────────────────────────── -->
      <Transition name="fade">
        <div v-if="showA" class="v-modal-bg img-backdrop" @click.self="closeAll">
          <div class="img-modal">
            <div class="img-modal-bar">
              <div class="img-modal-meta">
                <span class="modal-cat">{{ active?.setName }}</span>
                <span class="modal-pts-pill">{{ t.points(active?.position * 100) }}</span>
              </div>
              <button class="v-close" @click="closeAll"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="ans-area">
              <div class="ans-img-wrap">
                <img v-if="active?.image" :src="active.image" class="ans-img" alt="" />
              </div>
              <div class="ans-overlay">
                <div class="ans-label">{{ t.answer }}</div>
                <div class="ans-text">{{ active?.answer }}</div>
              </div>
            </div>
            <div class="img-modal-foot answer-btns">
              <button class="ans-btn ans-blue" @click="mark('t1')">
                <kbd>1</kbd> <i class="bi bi-check-circle-fill"></i> {{ names.t1 }} +{{
                  award('t1')
                }}
              </button>
              <button class="ans-btn ans-wrong" @click="mark('wrong')">
                <kbd>3</kbd> <i class="bi bi-x-circle-fill"></i> {{ t.wrong }}
              </button>
              <button class="ans-btn ans-red" @click="mark('t2')">
                <kbd>2</kbd> <i class="bi bi-check-circle-fill"></i> {{ names.t2 }} +{{
                  award('t2')
                }}
              </button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- ── Final results ──────────────────────────────────── -->
      <Transition name="fade">
        <div v-if="showResults" class="v-modal-bg img-backdrop" @click.self="showResults = false">
          <div class="results-modal">
            <div class="results-label">{{ t.gameOver }}</div>
            <div class="results-winner" :class="winner === 'tie' ? '' : `win-${winner}`">
              <i class="bi bi-trophy-fill"></i>
              {{ winner === 'tie' ? t.tie : t.wins(names[winner]) }}
            </div>
            <div class="results-scores">
              <div class="rs rs-blue">
                <span>{{ names.t1 }}</span
                ><b>{{ scores.t1.toLocaleString() }}</b>
              </div>
              <div class="rs rs-red">
                <span>{{ names.t2 }}</span
                ><b>{{ scores.t2.toLocaleString() }}</b>
              </div>
            </div>
            <div class="results-actions">
              <button class="btn-ghost" @click="showResults = false">{{ t.close }}</button>
              <button class="btn-gold" @click="newGame">{{ t.playAgain }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '../lib/db'
import { applyMark, formatClock, getWinner, isGameOver, questionPoints } from '../lib/scoring'
import { GAME_TEXT, LANGUAGES, translateTeamName } from '../lib/gameText'

const route = useRoute()
const quizId = route.params.id
const STORAGE_KEY = `quizz:game:${quizId}`

const TIMER_OPTIONS = [0, 15, 30, 60]

const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const unavailable = ref(0)
const quizName = ref('')
const sets = ref([])
const questions = ref([])

// ── Persisted game state ────────────────────────────────────────
const scores = reactive({ t1: 0, t2: 0 })
const names = reactive({ ...GAME_TEXT.en.teams })
// per team and power-up: true = armed, 'used' = spent
const powerups = reactive({ t1: {}, t2: {} })
const questionStates = reactive({})
const timerSeconds = ref(0)
const language = ref(null) // null until the players choose one

const t = computed(() => GAME_TEXT[language.value ?? 'en'])
const askLanguage = computed(() => !loading.value && sets.value.length > 0 && !language.value)

function setLanguage(code) {
  language.value = code
  for (const team of ['t1', 't2']) names[team] = translateTeamName(names[team], team, code)
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!saved) return
    Object.assign(scores, saved.scores)
    Object.assign(names, saved.names)
    Object.assign(powerups.t1, saved.powerups?.t1)
    Object.assign(powerups.t2, saved.powerups?.t2)
    Object.assign(questionStates, saved.questionStates)
    timerSeconds.value = saved.timerSeconds ?? 0
    // a refresh in the middle of a game keeps the language; a new game asks again
    const started = Object.keys(questionStates).length > 0 || scores.t1 !== 0 || scores.t2 !== 0
    if (started && GAME_TEXT[saved.language]) language.value = saved.language
  } catch {
    // unreadable or blocked storage: start a fresh game
  }
}

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        scores,
        names,
        powerups,
        questionStates,
        timerSeconds: timerSeconds.value,
        language: language.value,
      })
    )
  } catch {
    // storage full or blocked: the game still works, it just won't survive a refresh
  }
}

watch([scores, names, powerups, questionStates, timerSeconds, language], persist, { deep: true })

function newGame() {
  scores.t1 = scores.t2 = 0
  powerups.t1 = {}
  powerups.t2 = {}
  for (const id of Object.keys(questionStates)) delete questionStates[id]
  showResults.value = false
}

function resetGame() {
  if (confirm(t.value.confirmReset)) newGame()
}

// ── Board ───────────────────────────────────────────────────────
const showQ = ref(false)
const showA = ref(false)
const showResults = ref(false)
const active = ref(null)

const gameOver = computed(() => isGameOver(questions.value, questionStates))
const winner = computed(() => getWinner(scores))

function getQ(setId, position) {
  return questions.value.find((q) => q.set_id === setId && q.position === position) ?? null
}

function cellClass(setId, pos) {
  const q = getQ(setId, pos)
  if (!q) return 'cell-empty'
  const s = questionStates[q.id]
  if (!s) return 'cell-open'
  if (s === 't1') return 'cell-t1'
  if (s === 't2') return 'cell-t2'
  return 'cell-wrong'
}

// ── Power-ups ───────────────────────────────────────────────────
function togglePowerup(team, key) {
  const current = powerups[team][key]
  powerups[team][key] = current === true ? false : current === 'used' ? false : true
}

function puClass(team, key) {
  const v = powerups[team][key]
  return { active: v === true, used: v === 'used' }
}

function award(team) {
  if (!active.value) return 0
  return questionPoints(active.value.position, powerups[team].x2 === true)
}

// ── Timer ───────────────────────────────────────────────────────
const timeLeft = ref(0)
let tick = null

function stopTimer() {
  clearInterval(tick)
  tick = null
}

function startTimer() {
  stopTimer()
  if (!timerSeconds.value) return
  timeLeft.value = timerSeconds.value
  tick = setInterval(() => {
    timeLeft.value -= 1
    if (timeLeft.value <= 0) stopTimer()
  }, 1000)
}

// ── Question flow ───────────────────────────────────────────────
function openQ(setId, pos) {
  const q = getQ(setId, pos)
  if (!q || questionStates[q.id]) return
  active.value = q
  showQ.value = true
  startTimer()
}

function reveal() {
  stopTimer()
  showQ.value = false
  showA.value = true
}

function mark(team) {
  if (!active.value) return
  const doubled = team !== 'wrong' && powerups[team].x2 === true
  const pts = questionPoints(active.value.position, doubled)
  questionStates[active.value.id] = team
  Object.assign(scores, applyMark(scores, team, pts))
  if (doubled) powerups[team].x2 = 'used'
  closeAll()
  if (gameOver.value) showResults.value = true
}

function closeAll() {
  stopTimer()
  showQ.value = false
  showA.value = false
  active.value = null
}

function adjustScore(team, delta) {
  scores[team] += delta
}

// ── Keyboard: Space reveal, 1/2 mark a team, 3 or W wrong, Esc close ──
function onKey(e) {
  if (askLanguage.value) return
  if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (showResults.value) showResults.value = false
    else closeAll()
  } else if (showQ.value && e.key === ' ') {
    e.preventDefault()
    reveal()
  } else if (showA.value) {
    if (e.key === '1') mark('t1')
    else if (e.key === '2') mark('t2')
    else if (e.key === '3' || e.key.toLowerCase() === 'w') mark('wrong')
  }
}

// ── Load ────────────────────────────────────────────────────────
onMounted(async () => {
  window.addEventListener('keydown', onKey)
  restore()

  const [quizRes, qsRes] = await Promise.all([
    db.from('quizzes').select('name').eq('id', quizId).maybeSingle(),
    db.from('quiz_sets').select('set_id').eq('quiz_id', quizId),
  ])
  const err = quizRes.error || qsRes.error
  if (err) {
    loadError.value = err.message
  } else if (!quizRes.data) {
    notFound.value = true
  } else {
    quizName.value = quizRes.data.name
    const setIds = qsRes.data.map((r) => r.set_id)
    if (setIds.length) {
      const [setsRes, qRes] = await Promise.all([
        db.from('sets').select('id, name').in('id', setIds).order('name'),
        db.from('questions').select('*').in('set_id', setIds).order('position'),
      ])
      if (setsRes.error || qRes.error) {
        loadError.value = (setsRes.error || qRes.error).message
      } else {
        const setMap = Object.fromEntries(setsRes.data.map((s) => [s.id, s.name]))
        sets.value = setsRes.data
        questions.value = qRes.data.map((q) => ({ ...q, setName: setMap[q.set_id] ?? '' }))
        // row level security hides sets that were rejected after being added to the quiz
        unavailable.value = setIds.length - setsRes.data.length
      }
    }
  }
  loading.value = false
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  stopTimer()
})
</script>

<style scoped>
.game {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 52px);
  overflow: hidden;
  background: var(--bg);
}

.scores {
  display: flex;
  align-items: stretch;
  gap: 6px;
  padding: 8px 10px;
  background: #080c1e;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  /* keeps the power-up explanations above the board */
  position: relative;
  z-index: 10;
}

.team {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  padding: 6px 10px;
  border-radius: var(--radius);
}
.team-blue {
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.2);
  justify-content: flex-start;
}
.team-red {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  justify-content: flex-end;
}

.team-left,
.team-right {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 90px;
}

.team-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}
.team-blue .team-label {
  color: var(--blue);
}
.team-red .team-label {
  color: var(--red);
}

.team-score {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  line-height: 1.1;
  color: #fff;
}

.score-btns {
  display: flex;
  gap: 4px;
  margin-top: 2px;
}
.score-btns button {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--muted);
  font-size: 0.7rem;
  padding: 2px 6px;
  cursor: pointer;
  transition: all 0.15s;
}
.score-btns button:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.powerups {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  flex: 1;
}
.team-red .powerups {
  justify-content: flex-end;
}
.pu {
  position: relative;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  color: #cbd5e1;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 7px 13px;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.pu:hover {
  border-color: rgba(255, 255, 255, 0.4);
  color: #fff;
}
.pu-hint {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 240px;
  padding: 0.6rem 0.8rem;
  background: #1e293b;
  border: 1px solid rgba(245, 197, 24, 0.5);
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.4;
  text-align: left;
  white-space: normal;
  pointer-events: none;
  visibility: hidden;
  opacity: 0;
  transition: opacity 0.12s;
}
.team-red .pu-hint {
  left: auto;
  right: 0;
}
.pu:hover .pu-hint,
.pu:focus-visible .pu-hint {
  visibility: visible;
  opacity: 1;
}
.team-blue .pu.active {
  background: rgba(59, 130, 246, 0.2);
  border-color: var(--blue);
  color: var(--blue);
}
.team-red .pu.active {
  background: rgba(239, 68, 68, 0.2);
  border-color: var(--red);
  color: var(--red);
}

.board-title {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 120px;
  padding: 0 12px;
}
.quiz-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.2rem;
  letter-spacing: 0.1em;
  color: var(--gold);
  text-align: center;
}

.board-wrap {
  flex: 1;
  overflow: auto;
  padding: 8px;
}
.board-loading {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  color: var(--muted);
}

.board {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(100px, 1fr));
  grid-auto-rows: 1fr;
  gap: 5px;
  height: 100%;
  min-height: 400px;
}

.cell {
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  overflow: hidden;
  transition:
    filter 0.15s,
    transform 0.1s;
}
.cat-header {
  background: linear-gradient(160deg, #0d1547, #1a2870);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  font-weight: 700;
  font-size: clamp(0.65rem, 1.1vw, 0.95rem);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 8px 6px;
  grid-row: 1;
}
.cell-q {
  cursor: pointer;
}
.cell-open {
  background: linear-gradient(160deg, #1a2d9e, #2540cc);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.cell-open:hover {
  filter: brightness(1.2);
  transform: scale(1.02);
}
.cell-t1 {
  background: rgba(59, 130, 246, 0.18);
  border: 1px solid rgba(59, 130, 246, 0.35);
  cursor: default;
}
.cell-t2 {
  background: rgba(239, 68, 68, 0.18);
  border: 1px solid rgba(239, 68, 68, 0.35);
  cursor: default;
}
.cell-wrong {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  cursor: default;
}
.cell-empty {
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed rgba(255, 255, 255, 0.05);
  cursor: default;
}

.pts-val {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(1.4rem, 3.5vw, 2.6rem);
  color: var(--gold);
  text-shadow: 0 0 20px rgba(245, 197, 24, 0.25);
  line-height: 1;
}
.check-t1 {
  font-size: clamp(1.2rem, 2.5vw, 2rem);
  color: var(--blue);
}
.check-t2 {
  font-size: clamp(1.2rem, 2.5vw, 2rem);
  color: var(--red);
}
.check-wrong {
  font-size: clamp(1.2rem, 2.5vw, 2rem);
  color: #374151;
}

.img-backdrop {
  align-items: center;
  justify-content: center;
}
.img-modal {
  width: min(900px, 96vw);
  max-height: 92vh;
  background: #080c1e;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 32px 100px rgba(0, 0, 0, 0.8);
}
.img-modal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1.1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  flex-shrink: 0;
}
.img-modal-meta {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}
.modal-cat {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--gold);
}
.modal-pts-pill {
  background: rgba(245, 197, 24, 0.12);
  border: 1px solid rgba(245, 197, 24, 0.25);
  border-radius: 20px;
  padding: 2px 10px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--gold);
}
.modal-hint {
  font-size: 0.78rem;
  color: var(--muted);
  font-style: italic;
}

.img-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #04060f;
  min-height: 0;
}
.main-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  display: block;
}
.no-img {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 3rem;
}
.q-text-only {
  font-size: clamp(1.4rem, 3vw, 2.2rem);
  font-weight: 700;
  color: #fff;
  text-align: center;
}

.img-modal-foot {
  padding: 0.85rem 1.1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}
.reveal-btn {
  flex: 1;
  background: var(--gold);
  color: #000;
  border: none;
  border-radius: 10px;
  padding: 0.75rem 2rem;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: opacity 0.15s;
}
.reveal-btn:hover {
  opacity: 0.88;
}

.ans-area {
  flex: 1;
  display: flex;
  min-height: 0;
  background: #04060f;
}
.ans-img-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-right: 1px solid rgba(255, 255, 255, 0.07);
}
.ans-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  filter: brightness(0.55);
}
.ans-overlay {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem 1.5rem;
  gap: 0.6rem;
}
.ans-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
}
.ans-text {
  font-size: clamp(1.3rem, 2.5vw, 2rem);
  font-weight: 800;
  color: var(--green);
  text-align: center;
  line-height: 1.3;
}

.answer-btns {
  justify-content: stretch;
}
.ans-btn {
  flex: 1;
  border: none;
  border-radius: 10px;
  padding: 0.75rem 0.5rem;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  transition:
    filter 0.15s,
    transform 0.1s;
}
.ans-btn:hover {
  filter: brightness(1.15);
}
.ans-btn:active {
  transform: scale(0.97);
}
.ans-blue {
  background: var(--blue);
  color: #fff;
}
.ans-red {
  background: var(--red);
  color: #fff;
}
.ans-wrong {
  background: #1e2535;
  color: #6b7280;
  border: 1px solid #374151;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.team-name {
  background: transparent;
  border: none;
  border-bottom: 1px dashed transparent;
  text-align: center;
  width: 110px;
  outline: none;
  font-family: inherit;
}
.team-name:hover,
.team-name:focus {
  border-bottom-color: var(--border);
}
.pu.used {
  text-decoration: line-through;
  color: #64748b;
  background: transparent;
}
.game-tools {
  display: flex;
  gap: 4px;
  margin-left: 10px;
  align-items: center;
}
.tool-select,
.tool-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  color: #cbd5e1;
  font-size: 0.9rem;
  padding: 6px 8px;
  cursor: pointer;
}
/* the opened list has its own background, so it needs its own colours */
.tool-select option {
  background: #0d1230;
  color: #fff;
}
.tool-select:hover,
.tool-btn:hover {
  color: #fff;
}
.notice {
  background: rgba(245, 197, 24, 0.08);
  border: 1px solid rgba(245, 197, 24, 0.25);
  color: var(--gold);
  border-radius: 8px;
  padding: 0.5rem 0.8rem;
  font-size: 0.8rem;
  margin-bottom: 6px;
}
.timer {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.4rem;
  color: var(--gold);
  margin-left: auto;
  margin-right: 0.8rem;
}
.timer-low {
  color: var(--red);
}
kbd {
  background: rgba(0, 0, 0, 0.25);
  border-radius: 4px;
  padding: 0 6px;
  font-size: 0.7rem;
  font-family: inherit;
  opacity: 0.75;
}
.results-modal {
  width: min(480px, 94vw);
  background: #080c1e;
  border: 1px solid rgba(245, 197, 24, 0.3);
  border-radius: 18px;
  padding: 2rem;
  text-align: center;
  box-shadow: 0 32px 100px rgba(0, 0, 0, 0.8);
}
.results-label {
  font-size: 0.75rem;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--muted);
}
.results-winner {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.6rem;
  color: var(--gold);
  margin: 0.6rem 0 1.2rem;
}
.language-title {
  color: #fff;
  font-size: 1.2rem;
  margin: 0.8rem 0 1.4rem;
}
.language-btn {
  flex: 1;
  padding: 0.9rem;
  font-size: 1rem;
}
.results-winner .bi {
  margin-right: 0.4rem;
}
.win-t1 {
  color: var(--blue);
}
.win-t2 {
  color: var(--red);
}
.results-scores {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.rs {
  flex: 1;
  border-radius: 10px;
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
}
.rs span {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.rs b {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  font-weight: 400;
  color: #fff;
}
.rs-blue {
  background: rgba(59, 130, 246, 0.12);
  color: var(--blue);
}
.rs-red {
  background: rgba(239, 68, 68, 0.12);
  color: var(--red);
}
.results-actions {
  display: flex;
  gap: 0.6rem;
  justify-content: center;
}
</style>
