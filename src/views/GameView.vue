<template>
  <div class="game" :style="{ '--turn': current?.color }">
    <template v-if="started">
      <!-- ── Whose turn ─────────────────────────────────────────── -->
      <div class="turn-bar">
        <Transition name="turn" mode="out-in">
          <div v-if="!gameOver" :key="current.id" class="turn-now" aria-live="polite">
            <span class="turn-label">{{ t.onTurn }}</span>
            <span class="turn-name">{{ current.name }}</span>
          </div>
          <div v-else class="turn-now">
            <span class="turn-name">{{ t.gameOver }}</span>
            <button class="btn-gold" @click="showResults = true">
              <i class="bi bi-trophy-fill"></i>
            </button>
          </div>
        </Transition>

        <div v-if="!gameOver" class="powerups">
          <button
            v-for="(pu, key) in t.powerups"
            :key="key"
            class="pu"
            :class="puClass(current, key)"
            :aria-pressed="current.powerups[key] === true"
            :aria-describedby="`hint-${key}`"
            @click="togglePowerup(current, key)"
          >
            <i class="bi" :class="POWERUP_ICONS[key]"></i> {{ pu.label }}
            <span :id="`hint-${key}`" class="pu-hint" role="tooltip">{{ pu.hint }}</span>
          </button>
        </div>

        <div class="game-tools">
          <select
            v-model.number="timerSeconds"
            class="tool"
            :title="t.timerHint"
            :aria-label="t.timerHint"
          >
            <option v-for="seconds in TIMER_OPTIONS" :key="seconds" :value="seconds">
              {{ seconds ? t.timer(seconds) : t.noTimer }}
            </option>
          </select>
          <select
            :value="language"
            class="tool"
            :title="t.language"
            :aria-label="t.language"
            @change="setLanguage($event.target.value)"
          >
            <option v-for="l in LANGUAGES" :key="l.code" :value="l.code">
              {{ l.code.toUpperCase() }}
            </option>
          </select>
          <button class="tool" :title="t.fullscreen" :aria-label="t.fullscreen" @click="fullscreen">
            <i class="bi bi-arrows-fullscreen"></i>
          </button>
          <button class="tool" :title="t.reset" :aria-label="t.reset" @click="resetGame">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>

      <!-- ── Teams ──────────────────────────────────────────────── -->
      <div class="teams">
        <div
          v-for="(team, i) in teams"
          :key="team.id"
          class="team"
          :class="{ 'team-now': !gameOver && i === turn }"
          :style="{ '--c': team.color }"
        >
          <div class="team-top">
            <input
              v-model="team.name"
              class="team-name"
              maxlength="20"
              :aria-label="t.teamName(i + 1)"
            />
            <template v-if="!gameOver">
              <span v-if="i === turn" class="badge badge-now">{{ t.onTurn }}</span>
              <button
                v-else
                class="badge"
                :class="{ 'badge-next': i === upNext }"
                :title="t.giveTurn(team.name)"
                :aria-label="t.giveTurn(team.name)"
                @click="turn = i"
              >
                <template v-if="i === upNext">{{ t.upNext }}</template>
                <i v-else class="bi bi-play-fill"></i>
              </button>
            </template>
          </div>
          <div class="team-bottom">
            <button
              class="score-btn"
              :title="t.removePoints"
              :aria-label="t.removePoints"
              @click="team.score -= 100"
            >
              −
            </button>
            <span class="team-score">{{ team.score.toLocaleString() }}</span>
            <button
              class="score-btn"
              :title="t.addPoints"
              :aria-label="t.addPoints"
              @click="team.score += 100"
            >
              +
            </button>
            <div class="team-pus">
              <button
                v-for="(pu, key) in t.powerups"
                :key="key"
                class="pu-icon"
                :class="puClass(team, key)"
                :title="pu.label"
                :aria-label="`${team.name}: ${pu.label}`"
                :aria-pressed="team.powerups[key] === true"
                @click="togglePowerup(team, key)"
              >
                <i class="bi" :class="POWERUP_ICONS[key]"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ── Board ───────────────────────────────────────────────── -->
    <div class="board-wrap">
      <div v-if="loading" class="board-message">
        <div class="spinner"></div>
        <p>{{ t.loading }}</p>
      </div>
      <div v-else-if="notFound" class="board-message">
        <i class="bi bi-question-circle"></i>
        <h2>{{ t.notFound }}</h2>
        <RouterLink to="/" class="link-gold">{{ t.back }}</RouterLink>
      </div>
      <div v-else-if="loadError" class="board-message">
        <i class="bi bi-exclamation-triangle"></i>
        <h2>{{ t.loadError }}</h2>
        <p>{{ loadError }}</p>
      </div>
      <div v-else-if="sets.length === 0" class="board-message">
        <i class="bi bi-collection"></i>
        <h2>{{ t.noSets }}</h2>
        <p v-if="unavailable">{{ t.unavailable(unavailable) }}</p>
      </div>

      <template v-else>
        <div v-if="unavailable" class="notice">
          <i class="bi bi-info-circle"></i> {{ t.unavailable(unavailable) }}
        </div>
        <div class="board" :style="{ '--cols': sets.length }">
          <div v-for="set in sets" :key="`h${set.id}`" class="cell cat-header">{{ set.name }}</div>
          <template v-for="pos in 5" :key="`r${pos}`">
            <button
              v-for="set in sets"
              :key="`${set.id}-${pos}`"
              class="cell"
              :class="cellClass(set.id, pos)"
              :style="{ '--c': cellTeam(set.id, pos)?.color }"
              :disabled="!isOpen(set.id, pos)"
              :aria-label="`${set.name}, ${t.points(pos * 100)}`"
              @click="openQ(set.id, pos)"
            >
              <template v-if="isOpen(set.id, pos)">{{ pos * 100 }}</template>
              <i v-else-if="cellTeam(set.id, pos)" class="bi bi-check-lg"></i>
              <i v-else-if="getQ(set.id, pos)" class="bi bi-x-lg"></i>
            </button>
          </template>
        </div>
      </template>
    </div>

    <Teleport to="body">
      <!-- ── Before the game ──────────────────────────────────── -->
      <div v-if="askSetup" class="v-modal-bg backdrop">
        <GameSetup
          :quiz-name="quizName"
          :initial-language="language"
          :initial-names="teams.map((team) => team.name)"
          @start="startGame"
        />
      </div>

      <!-- ── Question, then answer ────────────────────────────── -->
      <Transition name="fade">
        <div
          v-if="active"
          class="v-modal-bg backdrop"
          :style="{ '--turn': current.color }"
          @click.self="closeQ"
        >
          <div class="q-modal" role="dialog" aria-modal="true" :aria-label="active.setName">
            <div class="q-bar">
              <span class="q-team">{{ current.name }}</span>
              <span class="q-cat">{{ active.setName }}</span>
              <span class="q-pts">{{ t.points(award(current)) }}</span>
              <span
                v-if="timerSeconds && !revealed"
                class="timer"
                :class="{ 'timer-low': timeLeft <= 5 }"
              >
                <i class="bi bi-stopwatch"></i> {{ formatClock(timeLeft) }}
              </span>
              <button class="v-close" :aria-label="t.close" @click="closeQ">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>

            <div v-if="active.image" class="q-image">
              <img :src="active.image" :alt="t.questionImage" />
            </div>
            <p v-if="active.question" class="q-text" :class="{ 'q-text-only': !active.image }">
              {{ active.question }}
            </p>

            <div v-if="!revealed" class="q-foot">
              <button class="act act-reveal" @click="reveal">
                <i class="bi bi-eye-fill"></i> {{ t.reveal }} <kbd>{{ t.space }}</kbd>
              </button>
            </div>
            <template v-else>
              <div class="q-answer" aria-live="polite">
                <span>{{ t.answer }}</span> {{ active.answer }}
              </div>
              <div class="q-foot">
                <button class="act act-correct" @click="finish(current)">
                  <i class="bi bi-check-lg"></i> {{ t.correct }} +{{ award(current) }}
                  <kbd>1</kbd>
                </button>
                <button class="act act-wrong" @click="finish(null)">
                  <i class="bi bi-x-lg"></i> {{ t.wrong }} <kbd>2</kbd>
                </button>
                <button
                  v-for="team in stealers"
                  :key="team.id"
                  class="act act-steal"
                  :style="{ '--c': team.color }"
                  @click="finish(team, true)"
                >
                  <i class="bi" :class="POWERUP_ICONS.steal"></i> {{ t.stealBy(team.name) }} +{{
                    award(team)
                  }}
                </button>
              </div>
            </template>
          </div>
        </div>
      </Transition>

      <!-- ── Next team, shown briefly after each question ─────── -->
      <Transition name="fade">
        <div v-if="splash" class="splash" :style="{ '--turn': current.color }" aria-hidden="true">
          <div class="splash-band">
            <span class="turn-label">{{ t.onTurn }}</span>
            <span class="splash-name">{{ current.name }}</span>
          </div>
        </div>
      </Transition>

      <!-- ── Final results ────────────────────────────────────── -->
      <Transition name="fade">
        <div v-if="showResults" class="v-modal-bg backdrop" @click.self="showResults = false">
          <div class="results" role="dialog" aria-modal="true">
            <i class="bi bi-trophy-fill results-cup"></i>
            <div class="results-title">
              {{ winners.length > 1 ? t.tie : t.wins(winners[0].name) }}
            </div>
            <ol class="results-list">
              <li
                v-for="team in rankTeams(teams)"
                :key="team.id"
                :class="{ best: winners.includes(team) }"
                :style="{ '--c': team.color }"
              >
                <span>{{ team.name }}</span>
                <b>{{ team.score.toLocaleString() }}</b>
              </li>
            </ol>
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
import GameSetup from '../components/GameSetup.vue'
import { db } from '../lib/db'
import { GAME_TEXT, LANGUAGES, TEAM_COLORS, translateTeamName } from '../lib/gameText'
import {
  formatClock,
  getWinners,
  isGameOver,
  nextTurn,
  questionPoints,
  rankTeams,
} from '../lib/scoring'

const route = useRoute()
const quizId = route.params.id
const STORAGE_KEY = `quizz:game:${quizId}`
const LANGUAGE_KEY = 'quizz:language'
const SPLASH_MS = 1800
const TIMER_OPTIONS = [0, 15, 30, 60]
const POWERUP_ICONS = {
  swap: 'bi-arrow-left-right',
  x2: 'bi-lightning-charge-fill',
  x3: 'bi-arrow-repeat',
  block: 'bi-shield-fill',
  ban: 'bi-slash-circle',
  steal: 'bi-hand-index-thumb-fill',
}

const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const unavailable = ref(0)
const quizName = ref('')
const sets = ref([])
const questions = ref([])

// ── Game state (saved in the browser) ───────────────────────────
const started = ref(false)
// { id: 't1', name, color, score, powerups }, where a power-up is true (on) or 'used'
const teams = ref([])
const turn = ref(0)
const questionStates = reactive({}) // question id → id of the team that scored, or 'wrong'
const timerSeconds = ref(0)
const language = ref('bs')

const t = computed(() => GAME_TEXT[language.value])
const current = computed(() => teams.value[turn.value])
const upNext = computed(() => nextTurn(turn.value, teams.value.length))
const gameOver = computed(() => isGameOver(questions.value, questionStates))
const winners = computed(() => getWinners(teams.value))
const askSetup = computed(() => !loading.value && sets.value.length > 0 && !started.value)

const makeTeam = (name, i) => ({
  id: `t${i + 1}`,
  name,
  color: TEAM_COLORS[i],
  score: 0,
  powerups: {},
})

function restore() {
  try {
    const lastLanguage = localStorage.getItem(LANGUAGE_KEY)
    if (GAME_TEXT[lastLanguage]) language.value = lastLanguage
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!Array.isArray(saved?.teams)) return
    teams.value = saved.teams
    turn.value = saved.turn
    timerSeconds.value = saved.timerSeconds
    Object.assign(questionStates, saved.questionStates)
    // continue a game in progress; otherwise ask about the teams again
    started.value =
      Object.keys(questionStates).length > 0 || teams.value.some((team) => team.score !== 0)
  } catch {
    // unreadable or blocked storage: start a fresh game
  }
}

function persist() {
  try {
    localStorage.setItem(LANGUAGE_KEY, language.value)
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        teams: teams.value,
        turn: turn.value,
        questionStates,
        timerSeconds: timerSeconds.value,
      })
    )
  } catch {
    // storage full or blocked: the game still works, it just won't survive a refresh
  }
}

function setLanguage(code) {
  language.value = code
  for (const team of teams.value) team.name = translateTeamName(team.name, team.id, code)
}

function startGame({ language: code, names }) {
  language.value = code
  teams.value = names.map((name, i) => makeTeam(name.trim() || t.value.teams[`t${i + 1}`], i))
  turn.value = 0
  started.value = true
  announceTurn()
}

// Clears the board and opens the setup again, with the same teams filled in.
function newGame() {
  for (const id of Object.keys(questionStates)) delete questionStates[id]
  teams.value = teams.value.map((team, i) => makeTeam(team.name, i))
  turn.value = 0
  showResults.value = false
  started.value = false
}

function resetGame() {
  if (confirm(t.value.confirmReset)) newGame()
}

function fullscreen() {
  const change = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
  change?.catch(() => {}) // the browser may refuse, which is harmless
}

// ── Board ───────────────────────────────────────────────────────
const active = ref(null)
const revealed = ref(false)
const showResults = ref(false)

const getQ = (setId, position) =>
  questions.value.find((q) => q.set_id === setId && q.position === position)

const isOpen = (setId, position) => {
  const q = getQ(setId, position)
  return Boolean(q) && !questionStates[q.id]
}

const cellTeam = (setId, position) =>
  teams.value.find((team) => team.id === questionStates[getQ(setId, position)?.id])

function cellClass(setId, position) {
  if (isOpen(setId, position)) return 'cell-open'
  return cellTeam(setId, position) ? 'cell-won' : 'cell-done'
}

// ── Power-ups ───────────────────────────────────────────────────
function togglePowerup(team, key) {
  team.powerups[key] = !team.powerups[key]
}

const puClass = (team, key) => ({
  on: team.powerups[key] === true,
  used: team.powerups[key] === 'used',
})

const award = (team) => questionPoints(active.value.position, team.powerups.x2 === true)
const stealers = computed(() =>
  teams.value.filter((team) => team !== current.value && team.powerups.steal === true)
)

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

// ── Turns ───────────────────────────────────────────────────────
const splash = ref(false)
let splashTimer = null

function announceTurn() {
  clearTimeout(splashTimer)
  splash.value = true
  splashTimer = setTimeout(() => (splash.value = false), SPLASH_MS)
}

function openQ(setId, position) {
  splash.value = false
  revealed.value = false
  active.value = getQ(setId, position)
  startTimer()
}

function reveal() {
  stopTimer()
  revealed.value = true
}

// Closing without a result keeps the question open and the turn unchanged.
function closeQ() {
  stopTimer()
  active.value = null
}

// Gives the points to `scorer` (null when the answer was wrong) and moves to the next team.
function finish(scorer, stolen = false) {
  if (!active.value) return
  if (scorer) {
    scorer.score += award(scorer)
    if (scorer.powerups.x2 === true) scorer.powerups.x2 = 'used'
    if (stolen) scorer.powerups.steal = 'used'
  }
  questionStates[active.value.id] = scorer?.id ?? 'wrong'
  closeQ()
  if (gameOver.value) {
    showResults.value = true
  } else {
    turn.value = upNext.value
    announceTurn()
  }
}

// ── Keyboard: Space reveal, 1 correct, 2 or W wrong, Esc close ───
function onKey(e) {
  if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (showResults.value) showResults.value = false
    else closeQ()
  } else if (active.value && !revealed.value && e.key === ' ') {
    e.preventDefault()
    reveal()
  } else if (active.value && revealed.value) {
    if (e.key === '1') finish(current.value)
    else if (e.key === '2' || e.key.toLowerCase() === 'w') finish(null)
  }
}

// ── Load ────────────────────────────────────────────────────────
onMounted(async () => {
  window.addEventListener('keydown', onKey)
  restore()
  watch([teams, turn, questionStates, timerSeconds, language], persist, { deep: true })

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
  clearTimeout(splashTimer)
})
</script>

<style scoped>
.game {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 52px);
  overflow: hidden;
  background: radial-gradient(ellipse at top, #101a4d, var(--bg) 65%);
}

/* ── Turn bar ── */
.turn-bar {
  position: relative;
  z-index: 10; /* keeps the power-up explanations above the board */
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem 1.2rem;
  padding: 0.6rem 1rem;
  background: linear-gradient(90deg, color-mix(in srgb, var(--turn) 70%, #06091a), #0d1230 75%);
  border-bottom: 3px solid var(--turn);
  transition: border-color 0.3s;
}
.turn-now {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}
.turn-label {
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
}
.turn-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.6rem;
  line-height: 1;
  letter-spacing: 0.04em;
  color: #fff;
}
.powerups {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
}
.pu {
  position: relative;
  padding: 0.55rem 0.8rem;
  background: rgba(6, 9, 26, 0.55);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-size: 0.92rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}
.pu:hover {
  border-color: #fff;
}
.pu.on,
.pu-icon.on {
  background: var(--gold);
  border-color: var(--gold);
  color: #000;
}
.pu.used,
.pu-icon.used {
  color: #64748b;
  text-decoration: line-through;
  border-style: dashed;
}
.pu-hint {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 250px;
  padding: 0.7rem 0.9rem;
  background: #1e293b;
  border: 1px solid rgba(245, 197, 24, 0.5);
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.92rem;
  font-weight: 500;
  line-height: 1.4;
  text-align: left;
  white-space: normal;
  pointer-events: none;
  visibility: hidden;
  opacity: 0;
  transition: opacity 0.12s;
}
.pu:hover .pu-hint,
.pu:focus-visible .pu-hint {
  visibility: visible;
  opacity: 1;
}
.game-tools {
  display: flex;
  gap: 5px;
}
.tool {
  padding: 0.45rem 0.55rem;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  color: #cbd5e1;
  font-size: 0.85rem;
  cursor: pointer;
}
.tool:hover {
  color: #fff;
}
/* the opened list has its own background, so it needs its own colours */
.tool option {
  background: #0d1230;
  color: #fff;
}

/* ── Teams ── */
.teams {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 8px;
  padding: 8px 8px 0;
}
.team {
  padding: 0.5rem 0.8rem;
  background: color-mix(in srgb, var(--c) 12%, #0a0f28);
  border: 2px solid color-mix(in srgb, var(--c) 35%, transparent);
  border-radius: 14px;
  transition:
    box-shadow 0.3s,
    border-color 0.3s,
    background 0.3s;
}
.team-now {
  background: color-mix(in srgb, var(--c) 30%, #0a0f28);
  border-color: var(--c);
  box-shadow: 0 0 22px color-mix(in srgb, var(--c) 55%, transparent);
}
.team-top,
.team-bottom {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.team-name {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  border-bottom: 1px dashed transparent;
  outline: none;
  color: #fff;
  font: inherit;
  font-size: 1rem;
  font-weight: 700;
  text-overflow: ellipsis;
}
.team-name:hover,
.team-name:focus {
  border-bottom-color: rgba(255, 255, 255, 0.5);
}
.badge {
  flex-shrink: 0;
  padding: 2px 9px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid transparent;
  border-radius: 20px;
  color: #cbd5e1;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
button.badge {
  cursor: pointer;
}
button.badge:hover {
  border-color: #fff;
}
.badge-now {
  background: #fff;
  color: #0a0f28;
}
.badge-next {
  border-color: rgba(255, 255, 255, 0.45);
  color: #fff;
}
.team-score {
  min-width: 2.2ch;
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  line-height: 1.1;
  text-align: center;
  color: #fff;
}
.score-btn {
  width: 26px;
  height: 26px;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  border-radius: 7px;
  color: #cbd5e1;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}
.score-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}
.team-pus {
  display: flex;
  gap: 3px;
  margin-left: auto;
}
.pu-icon {
  width: 25px;
  height: 25px;
  padding: 0;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid transparent;
  border-radius: 6px;
  color: #cbd5e1;
  font-size: 0.78rem;
  cursor: pointer;
}
.pu-icon:hover {
  border-color: #fff;
}

/* ── Board ── */
.board-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 8px;
}
.board-message {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  color: #94a3b8;
}
.board-message .bi {
  font-size: 3rem;
}
.notice {
  margin-bottom: 6px;
  padding: 0.5rem 0.8rem;
  background: rgba(245, 197, 24, 0.08);
  border: 1px solid rgba(245, 197, 24, 0.25);
  border-radius: 8px;
  color: var(--gold);
  font-size: 0.8rem;
}
.board {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(110px, 1fr));
  grid-template-rows: minmax(54px, 0.8fr);
  grid-auto-rows: 1fr;
  gap: 7px;
  height: 100%;
  min-height: 380px;
}
.cell {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: none;
  border-radius: 12px;
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(1.6rem, 3.6vw, 3.2rem);
  line-height: 1;
  text-align: center;
}
.cat-header {
  padding: 6px 8px;
  background: #111a4a;
  border-bottom: 3px solid var(--gold);
  color: #fff;
  font-family: inherit;
  font-size: clamp(0.75rem, 1.25vw, 1.25rem);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.cell-open {
  background: linear-gradient(160deg, #2e4be0, #1a2d9e);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
  color: var(--gold);
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
  cursor: pointer;
  transition:
    transform 0.12s,
    filter 0.12s;
}
.cell-open:hover,
.cell-open:focus-visible {
  filter: brightness(1.2);
  transform: scale(1.03);
  outline: 3px solid var(--turn);
}
.cell-won {
  background: color-mix(in srgb, var(--c) 28%, #0a0f28);
  color: var(--c);
}
.cell-done {
  background: rgba(255, 255, 255, 0.03);
  color: #334155;
}

/* ── Question ── */
.backdrop {
  align-items: center;
  justify-content: center;
}
.q-modal {
  width: min(1150px, 96vw);
  max-height: 96vh;
  display: flex;
  flex-direction: column;
  overflow: auto;
  background: #080c1e;
  border: 3px solid var(--turn);
  border-radius: 20px;
  box-shadow: 0 0 60px color-mix(in srgb, var(--turn) 45%, transparent);
}
.q-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.9rem;
  padding: 0.7rem 1rem;
}
.q-team {
  padding: 0.25rem 0.9rem;
  background: var(--turn);
  border-radius: 20px;
  color: #fff;
  font-size: 1.05rem;
  font-weight: 800;
}
.q-cat {
  color: #cbd5e1;
  font-weight: 700;
}
.q-pts {
  color: var(--gold);
  font-weight: 800;
}
.q-bar .v-close {
  margin-left: auto;
}
.timer {
  margin-left: auto;
  color: var(--gold);
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  line-height: 1;
}
.timer + .v-close {
  margin-left: 0;
}
.timer-low {
  color: var(--red);
}
.q-image {
  display: flex;
  justify-content: center;
  background: #04060f;
}
.q-image img {
  max-width: 100%;
  height: 58vh;
  object-fit: contain;
}
.q-text {
  margin: 0;
  padding: 0.8rem 1.2rem 0;
  color: #fff;
  font-size: clamp(1.1rem, 2vw, 1.6rem);
  font-weight: 700;
  text-align: center;
}
.q-text-only {
  padding: 4rem 2rem 3rem;
  font-size: clamp(1.6rem, 3.5vw, 2.8rem);
}
.q-answer {
  padding: 0.3rem 1.2rem 0;
  color: #4ade80;
  font-size: clamp(1.5rem, 3vw, 2.4rem);
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
}
.q-answer span {
  margin-right: 0.4rem;
  color: #94a3b8;
  font-size: 0.9rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  vertical-align: middle;
}
.q-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  padding: 0.9rem 1rem 1rem;
}
.act {
  flex: 1 1 200px;
  padding: 0.85rem 1rem;
  border: none;
  border-radius: 12px;
  color: #fff;
  font-size: 1.15rem;
  font-weight: 800;
  cursor: pointer;
}
.act:hover {
  filter: brightness(1.12);
}
.act-reveal {
  background: var(--gold);
  color: #000;
}
.act-correct {
  background: #15803d;
}
.act-wrong {
  background: #334155;
}
.act-steal {
  background: color-mix(in srgb, var(--c) 80%, #000);
}
kbd {
  margin-left: 0.3rem;
  padding: 1px 8px;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 5px;
  color: inherit;
  font-family: inherit;
  font-size: 0.8rem;
}

/* ── Next team ── */
.splash {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  background: rgba(6, 9, 26, 0.55);
  pointer-events: none;
}
.splash-band {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 1rem;
  background: color-mix(in srgb, var(--turn) 85%, #000);
  box-shadow: 0 0 80px var(--turn);
}
.splash-name {
  color: #fff;
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(3.5rem, 11vw, 8rem);
  line-height: 1;
  text-align: center;
}

/* ── Results ── */
.results {
  width: min(560px, 94vw);
  max-height: 94vh;
  overflow: auto;
  padding: 2rem;
  background: linear-gradient(170deg, #111a4a, #080c1e 60%);
  border: 1px solid rgba(245, 197, 24, 0.4);
  border-radius: 22px;
  text-align: center;
}
.results-cup {
  color: var(--gold);
  font-size: 3.4rem;
}
.results-title {
  margin: 0.3rem 0 1.2rem;
  color: #fff;
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.8rem;
  line-height: 1.1;
}
.results-list {
  display: grid;
  gap: 0.5rem;
  margin: 0 0 1.5rem;
  padding: 0;
  list-style: none;
}
.results-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 1.1rem;
  background: color-mix(in srgb, var(--c) 18%, #0a0f28);
  border: 2px solid transparent;
  border-radius: 12px;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 700;
}
.results-list .best {
  border-color: var(--gold);
}
.results-list b {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  font-weight: 400;
  line-height: 1;
}
.results-actions {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
}

/* ── Motion ── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.turn-enter-active,
.turn-leave-active {
  transition:
    opacity 0.18s,
    transform 0.18s;
}
.turn-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}
.turn-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}

/* On small or low screens the whole page scrolls instead of squeezing the board. */
@media (max-width: 800px), (max-height: 600px) {
  .game {
    height: auto;
    min-height: calc(100vh - 52px);
    overflow: visible;
  }
  .powerups {
    margin-left: 0;
  }
  .pu-hint {
    display: none;
  }
}
</style>
