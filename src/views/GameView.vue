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
            class="pu"
            :class="puClass(current, 'x2')"
            :disabled="current.powerups.x2 === 'used'"
            :aria-pressed="current.powerups.x2 === true"
            aria-describedby="hint-x2"
            @click="toggleDouble"
          >
            <i class="bi" :class="POWERUP_ICONS.x2"></i> {{ t.powerups.x2.label }}
            <span id="hint-x2" class="pu-hint" role="tooltip">{{ t.powerups.x2.hint }}</span>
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
          <button class="tool" :title="t.fullscreen" :aria-label="t.fullscreen" @click="fullscreen">
            <i class="bi bi-arrows-fullscreen"></i>
          </button>
          <button class="tool" :title="t.reset" :aria-label="t.reset" @click="askReset = true">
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
                @click="giveTurn(i)"
              >
                <template v-if="i === upNext">{{ t.upNext }}</template>
                <i v-else class="bi bi-play-fill"></i>
              </button>
            </template>
          </div>
          <div class="team-bottom">
            <span class="team-score">{{ team.score.toLocaleString() }}</span>
            <div class="team-pus">
              <span
                v-for="(pu, key) in powerupTexts"
                :key="key"
                class="pu-icon"
                :class="puClass(team, key)"
              >
                <i class="bi" :class="POWERUP_ICONS[key]" aria-hidden="true"></i>
                <span class="pu-hint" role="tooltip"
                  ><b>{{ pu.label }}</b
                  ><br />{{ pu.hint }}</span
                >
              </span>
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
              :disabled="!isOpen(set.id, pos) || getQ(set.id, pos).id === swappedId"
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
          :style="{ '--turn': answering[0].color }"
          @click.self="closeQ"
        >
          <div
            class="q-modal"
            :class="surprise && `has-surprise is-${surprise}`"
            role="dialog"
            aria-modal="true"
            :aria-label="active.setName"
          >
            <!-- covers the question for a moment, so nobody misses the surprise -->
            <Transition name="fade">
              <button v-if="intro" class="intro" @click="endIntro">
                <span class="intro-icon" aria-hidden="true">{{ SURPRISE_ICONS[surprise] }}</span>
                <span class="intro-title">{{ t.surprises[surprise].title }}</span>
                <span class="intro-text">{{ t.surprises[surprise].text }}</span>
              </button>
            </Transition>

            <div class="q-bar">
              <span
                v-for="team in answering"
                :key="team.id"
                class="q-team"
                :style="{ background: team.color }"
                >{{ team.name }}</span
              >
              <span class="q-cat">{{ active.setName }}</span>
              <span class="q-pts">{{ t.points(points) }}</span>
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

            <div v-if="surprise" class="surprise" role="status">
              <span class="surprise-icon" aria-hidden="true">{{ SURPRISE_ICONS[surprise] }}</span>
              <span class="surprise-title">{{ t.surprises[surprise].title }}</span>
              <span class="surprise-text">{{ t.surprises[surprise].text }}</span>
              <span v-if="surprise === 'gold'" class="surprise-value">×3</span>
              <span v-else-if="surprise === 'bomb'" class="surprise-value">−{{ points }}</span>
            </div>

            <div v-if="active.image" class="q-image">
              <img
                :key="active.id"
                :src="active.image"
                :alt="t.questionImage"
                :class="{ blurred: surprise === 'blur' && !revealed }"
              />
            </div>
            <p v-if="active.question" class="q-text" :class="{ 'q-text-only': !active.image }">
              {{ active.question }}
            </p>

            <p
              v-if="spent?.id === active.id && spent.key === 'letter' && !revealed"
              class="q-letters"
            >
              {{ firstLetters(active.answer) }}
            </p>

            <div v-if="picking" class="q-powers">
              <span class="pick-label">{{ t.pickTeam[picking] }}</span>
              <button
                v-for="team in pickOptions(picking)"
                :key="team.id"
                class="pu"
                :style="{ '--c': team.color }"
                @click="involve(picking, team)"
              >
                {{ team.name }}
              </button>
              <button class="btn-ghost" @click="picking = null">{{ t.cancel }}</button>
            </div>
            <div v-else-if="!revealed && !helper" class="q-powers">
              <button
                v-for="key in questionPowerups"
                :key="key"
                class="pu"
                :class="key === 'steal' ? 'pu-steal' : puClass(current, key)"
                :style="{ '--c': current.color }"
                :disabled="!canUse(key)"
                :aria-describedby="`hint-${key}`"
                @click="usePowerup(key)"
              >
                <i class="bi" :class="POWERUP_ICONS[key]"></i> {{ t.powerups[key].label }}
                <span :id="`hint-${key}`" class="pu-hint" role="tooltip">{{
                  t.powerups[key].hint
                }}</span>
              </button>
            </div>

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
                <button class="act act-correct" @click="finish(true)">
                  <i class="bi bi-check-lg"></i> {{ t.correct }} +{{ points }}
                  <kbd>1</kbd>
                </button>
                <button class="act act-wrong" @click="finish(false)">
                  <i class="bi bi-x-lg"></i> {{ t.wrong }}
                  <template v-if="surprise === 'bomb'">−{{ points }}</template> <kbd>2</kbd>
                </button>
              </div>
            </template>
          </div>
        </div>
      </Transition>

      <!-- ── Power-up message ─────────────────────────────────── -->
      <Transition name="fade">
        <div v-if="note" class="note" role="status" :style="{ '--c': note.color }">
          {{ note.text }}
        </div>
      </Transition>

      <!-- ── Restart ──────────────────────────────────────────── -->
      <Transition name="fade">
        <div v-if="askReset" class="v-modal-bg backdrop" @click.self="askReset = false">
          <div class="results" role="alertdialog" aria-modal="true" aria-labelledby="reset-title">
            <i class="bi bi-arrow-counterclockwise results-cup" aria-hidden="true"></i>
            <h2 id="reset-title" class="results-title">{{ t.resetTitle }}</h2>
            <p class="reset-text">{{ t.resetText }}</p>
            <div class="results-actions">
              <button
                class="act act-wrong"
                @vue:mounted="({ el }) => el.focus()"
                @click="askReset = false"
              >
                {{ t.cancel }}
              </button>
              <button class="act act-reset" @click="newGame">{{ t.resetConfirm }}</button>
            </div>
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
import { GAME_TEXT, TEAM_COLORS } from '../lib/gameText'
import {
  firstLetters,
  formatClock,
  getWinners,
  isGameOver,
  nextTurn,
  placeSurprises,
  questionPoints,
  rankTeams,
  settle,
} from '../lib/scoring'

const route = useRoute()
const quizId = route.params.id
const STORAGE_KEY = `quizz:game:${quizId}`
const LANGUAGE_KEY = 'quizz:language'
const TIMER_OPTIONS = [0, 15, 30, 60]
const NOTE_MS = 2500
const POWERUP_ICONS = {
  x2: 'bi-lightning-charge-fill',
  letter: 'bi-fonts',
  swap: 'bi-arrow-left-right',
  chance: 'bi-arrow-repeat',
  together: 'bi-people-fill',
  steal: 'bi-hand-index-thumb-fill',
}

const SURPRISE_ICONS = { gold: '💎', bomb: '💣', blur: '👓' }
const INTRO_MS = 2200

const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const unavailable = ref(0)
const quizName = ref('')
const sets = ref([])
const questions = ref([])

// ── Game state (saved in the browser) ───────────────────────────
const started = ref(false)
// { id: 't1', name, color, score, powerups }. A power-up is unset, true while it is
// in use, or 'used'.
const teams = ref([])
const turn = ref(0)
const questionStates = reactive({}) // question id → id of the team that scored, or 'wrong'
const surprises = ref({}) // question id → 'gold', 'bomb' or 'blur'
const spent = ref(null) // { id, key }: power-up the playing team already used on a question
const swappedId = ref(null) // question that was just put back, closed for this turn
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
    if (GAME_TEXT[saved.language]) language.value = saved.language
    surprises.value = saved.surprises ?? {}
    spent.value = saved.spent ?? null
    swappedId.value = saved.swappedId ?? null
    // a refresh closes the open question, so power-ups that were not played are given back
    teams.value.forEach(giveBack)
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
        surprises: surprises.value,
        spent: spent.value,
        swappedId: swappedId.value,
        questionStates,
        timerSeconds: timerSeconds.value,
        language: language.value,
      })
    )
  } catch {
    // storage full or blocked: the game still works, it just won't survive a refresh
  }
}

function startGame({ language: code, names }) {
  language.value = code
  teams.value = names.map((name, i) => makeTeam(name.trim() || t.value.teams[`t${i + 1}`], i))
  turn.value = 0
  surprises.value = placeSurprises(questions.value)
  started.value = true
}

// Clears the board and opens the setup again, with the same teams filled in.
function newGame() {
  for (const id of Object.keys(questionStates)) delete questionStates[id]
  teams.value = teams.value.map((team, i) => makeTeam(team.name, i))
  turn.value = 0
  spent.value = swappedId.value = null
  showResults.value = askReset.value = false
  started.value = false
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
const askReset = ref(false)
const surprise = computed(() => surprises.value[active.value?.id])

const getQ = (setId, position) =>
  questions.value.find((q) => q.set_id === setId && q.position === position)

const isOpen = (setId, position) => {
  const q = getQ(setId, position)
  return Boolean(q) && !questionStates[q.id]
}

const cellTeam = (setId, position) =>
  teams.value.find((team) => team.id === questionStates[getQ(setId, position)?.id])

function cellClass(setId, position) {
  if (swappedId.value && getQ(setId, position)?.id === swappedId.value)
    return 'cell-open cell-swapped'
  if (isOpen(setId, position)) return 'cell-open'
  return cellTeam(setId, position) ? 'cell-won' : 'cell-done'
}

// ── Power-ups ───────────────────────────────────────────────────
// Each one works once per game, and a team can use only one per question.
// 'steal' and 'together' bring in a second team, kept here while the question is open.
const helper = ref(null) // { key, team }
const picking = ref(null) // power-up that is waiting for a team to be chosen

const answering = computed(() => {
  if (!helper.value) return [current.value]
  const { key, team } = helper.value
  return key === 'together' ? [current.value, team] : [team]
})
const points = computed(() =>
  questionPoints(active.value.position, {
    doubled: current.value.powerups.x2 === true,
    golden: surprise.value === 'gold',
  })
)

// With two teams, playing together would give both the same points, so it is left out.
const powerupTexts = computed(() => {
  const { together, ...others } = t.value.powerups
  return teams.value.length > 2 ? { ...others, together } : others
})
const questionPowerups = computed(() => Object.keys(powerupTexts.value).filter((k) => k !== 'x2'))

const puClass = (team, key) => ({
  on: team.powerups[key] === true,
  used: team.powerups[key] === 'used',
})

const note = ref(null)
let noteTimer = null

function announce(team, key, other) {
  clearTimeout(noteTimer)
  note.value = { text: t.value.powerupNotes[key](team.name, other?.name), color: team.color }
  noteTimer = setTimeout(() => (note.value = null), NOTE_MS)
}

// Can be switched off again until a question is finished.
function toggleDouble() {
  const { powerups } = current.value
  if (active.value || powerups.x2 === 'used') return
  powerups.x2 = !powerups.x2
  if (powerups.x2) announce(current.value, 'x2')
}

// Every other team that still has its steal, or every other team that can be picked.
const pickOptions = (key) =>
  teams.value.filter((team) => team !== current.value && (key !== 'steal' || !team.powerups.steal))

function canUse(key) {
  if (key === 'steal') return pickOptions(key).length > 0
  const { powerups } = current.value
  if (powerups[key] || powerups.x2 === true || spent.value?.id === active.value.id) return false
  // swapping needs another question to pick
  return key !== 'swap' || questions.value.filter((q) => !questionStates[q.id]).length > 1
}

function usePowerup(key) {
  if (key === 'steal' || key === 'together') {
    const options = pickOptions(key)
    if (options.length === 1) involve(key, options[0])
    else picking.value = key
    return
  }
  current.value.powerups[key] = 'used'
  announce(current.value, key)
  if (key === 'swap') {
    swappedId.value = active.value.id
    closeQ()
  } else {
    spent.value = { id: active.value.id, key }
    if (key === 'chance') startTimer()
  }
}

function involve(key, team) {
  const owner = key === 'steal' ? team : current.value
  owner.powerups[key] = true
  helper.value = { key, team }
  picking.value = null
  announce(owner, key, team)
  startTimer()
}

function giveBack({ powerups }) {
  for (const key of ['steal', 'together']) if (powerups[key] === true) powerups[key] = false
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

// ── Questions and turns ─────────────────────────────────────────
const intro = ref(false) // the surprise is being announced
let introTimer = null

function openQ(setId, position) {
  revealed.value = false
  active.value = getQ(setId, position)
  if (!surprise.value) return startTimer()
  intro.value = true
  introTimer = setTimeout(endIntro, INTRO_MS)
}

// The answer timer only starts once the question can be seen.
function endIntro() {
  clearTimeout(introTimer)
  intro.value = false
  startTimer()
}

function reveal() {
  stopTimer()
  picking.value = null
  revealed.value = true
}

// Hands the turn over by hand. A question that was swapped is open to the next team.
function giveTurn(index) {
  turn.value = index
  swappedId.value = null
}

// Closing without a result keeps the question open and the turn unchanged, and gives
// back a power-up that was not played.
function closeQ() {
  stopTimer()
  clearTimeout(introTimer)
  intro.value = false
  teams.value.forEach(giveBack)
  helper.value = picking.value = null
  active.value = null
}

// Scores the answer, then moves to the next team.
function finish(correct) {
  if (!active.value) return
  const { changes, owner } = settle({
    correct,
    points: points.value,
    bomb: surprise.value === 'bomb',
    current: current.value.id,
    mode: helper.value?.key,
    other: helper.value?.team.id,
  })
  questionStates[active.value.id] = owner
  for (const team of teams.value) {
    team.score += changes[team.id] ?? 0
    for (const key of Object.keys(team.powerups))
      if (team.powerups[key] === true && (key !== 'x2' || team === current.value))
        team.powerups[key] = 'used'
  }
  spent.value = swappedId.value = null
  closeQ()
  if (gameOver.value) showResults.value = true
  else turn.value = upNext.value
}

// ── Keyboard: Space reveal, 1 correct, 2 or W wrong, Esc close ───
function onKey(e) {
  if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (askReset.value) askReset.value = false
    else if (showResults.value) showResults.value = false
    else if (picking.value) picking.value = null
    else closeQ()
  } else if (active.value && !revealed.value && e.key === ' ') {
    e.preventDefault()
    if (intro.value) endIntro()
    else reveal()
  } else if (active.value && revealed.value) {
    if (e.key === '1') finish(true)
    else if (e.key === '2' || e.key.toLowerCase() === 'w') finish(false)
  }
}

// ── Load ────────────────────────────────────────────────────────
onMounted(async () => {
  window.addEventListener('keydown', onKey)
  restore()
  watch(
    [teams, turn, surprises, spent, swappedId, questionStates, timerSeconds, language],
    persist,
    {
      deep: true,
    }
  )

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
  clearTimeout(introTimer)
  window.removeEventListener('keydown', onKey)
  clearTimeout(noteTimer)
  stopTimer()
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

/* the top bar is hidden in full screen, see App.vue */
html:fullscreen .game {
  height: 100vh;
}
@media (display-mode: fullscreen) {
  .game {
    height: 100vh;
  }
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
.pu:hover:not(:disabled) {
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
.pu:disabled {
  opacity: 0.55;
  cursor: default;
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
.pu-icon:hover .pu-hint,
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
  position: relative;
  z-index: 9;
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
.team-pus {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 3px;
  margin-left: auto;
}
.pu-icon {
  position: relative;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid transparent;
  border-radius: 8px;
  color: #fff;
}
.pu-icon.used {
  background: transparent;
  border-color: #334155;
  color: #475569;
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
.cell-open:hover:enabled,
.cell-open:focus-visible {
  filter: brightness(1.2);
  transform: scale(1.03);
  outline: 3px solid var(--turn);
}
/* still in the game, only not for the team that swapped it */
.cell-swapped {
  outline: 3px dashed var(--gold);
  outline-offset: -6px;
  cursor: not-allowed;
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
  overflow: hidden;
}
.q-image img {
  max-width: 100%;
  height: 52vh;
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
/* --s is the surprise's own colour, --on-s the text colour on top of it */
.is-gold {
  --s: #f5c518;
  --on-s: #1a1300;
}
.is-bomb {
  --s: #dc2626;
  --on-s: #fff;
}
.is-blur {
  --s: #0e7490;
  --on-s: #fff;
}
.has-surprise {
  position: relative;
  border: 5px solid var(--s);
  background: color-mix(in srgb, var(--s) 14%, #080c1e);
  animation: glow 1.3s ease-in-out infinite alternate;
}
@keyframes glow {
  from {
    box-shadow: 0 0 25px var(--s);
  }
  to {
    box-shadow: 0 0 95px var(--s);
  }
}
.has-surprise .q-image img {
  height: 47vh;
}
.surprise {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.9rem;
  padding: 0.35rem 1.1rem;
  background: var(--s);
  color: var(--on-s);
}
.surprise-icon {
  font-size: 1.9rem;
  line-height: 1.2;
}
.surprise-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  line-height: 1;
  letter-spacing: 0.04em;
}
.surprise-text {
  font-size: 1.1rem;
  font-weight: 700;
}
.surprise-value {
  margin-left: auto;
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.6rem;
  line-height: 1;
}
.intro {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: none;
  background: radial-gradient(circle, var(--s) 20%, color-mix(in srgb, var(--s) 45%, #000) 100%);
  color: var(--on-s);
  cursor: pointer;
}
.intro-icon {
  font-size: clamp(5rem, 22vh, 13rem);
  line-height: 1.1;
  animation: pop 0.6s cubic-bezier(0.2, 1.8, 0.4, 1) both;
}
.is-bomb .intro-icon {
  animation:
    pop 0.6s cubic-bezier(0.2, 1.8, 0.4, 1) both,
    shake 0.14s linear 0.6s infinite alternate;
}
.intro-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(3.4rem, 9vw, 7.5rem);
  line-height: 1;
  letter-spacing: 0.04em;
  animation: pop 0.6s 0.12s cubic-bezier(0.2, 1.5, 0.4, 1) both;
}
.intro-text {
  font-size: clamp(1.2rem, 2.6vw, 2.1rem);
  font-weight: 800;
}
@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.2) rotate(-12deg);
  }
}
@keyframes shake {
  from {
    transform: rotate(-7deg);
  }
  to {
    transform: rotate(7deg);
  }
}
/* relative to the screen height, so it looks equally blurry on a laptop and a TV */
.q-image .blurred {
  filter: blur(1.12vh);
}
.pick-label {
  align-self: center;
  color: #fff;
  font-weight: 700;
}
.q-letters {
  margin: 0;
  padding: 0.4rem 1.2rem 0;
  color: var(--gold);
  font-size: clamp(1.3rem, 2.6vw, 2.1rem);
  font-weight: 800;
  text-align: center;
}
.q-powers {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.8rem 1rem 0;
}
.q-powers .pu {
  background: color-mix(in srgb, var(--c) 30%, #0a0f28);
  border-color: var(--c);
}
/* open upwards, so the window does not cut them off */
.q-powers .pu-hint {
  top: auto;
  right: auto;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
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
.act-reset {
  background: #b91c1c;
}
.act-wrong {
  background: #334155;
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

/* ── Power-up message ── */
.note {
  position: fixed;
  top: 1rem;
  left: 50%;
  z-index: 1100;
  transform: translateX(-50%);
  padding: 0.6rem 1.4rem;
  background: color-mix(in srgb, var(--c) 75%, #000);
  border: 2px solid #fff;
  border-radius: 30px;
  color: #fff;
  font-size: 1.15rem;
  font-weight: 800;
  text-align: center;
  pointer-events: none;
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
.reset-text {
  margin: -0.4rem 0 1.5rem;
  color: #cbd5e1;
  font-size: 1.1rem;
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
    animation: none !important;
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
