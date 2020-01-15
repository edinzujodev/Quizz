<template>
  <div class="game">

    <!-- ── Scoreboard ──────────────────────────────────────────── -->
    <div class="scores">
      <div class="team team-blue">
        <div class="team-left">
          <span class="team-label">Blue Team</span>
          <div class="team-score">{{ t1Score.toLocaleString() }}</div>
          <div class="score-btns">
            <button @click="adjustScore('t1', -100)">−100</button>
            <button @click="adjustScore('t1', +100)">+100</button>
          </div>
        </div>
        <div class="powerups">
          <button v-for="pu in POWERUPS" :key="'a'+pu.key" class="pu"
            :class="{ active: t1Active[pu.key] }" @click="t1Active[pu.key] = !t1Active[pu.key]"
          >{{ pu.label }}</button>
        </div>
      </div>

      <div class="board-title">
        <div v-if="quizName" class="quiz-name">{{ quizName }}</div>
        <div v-else-if="loading" class="spinner" style="width:24px;height:24px;border-width:2px"></div>
      </div>

      <div class="team team-red">
        <div class="powerups">
          <button v-for="pu in POWERUPS" :key="'b'+pu.key" class="pu"
            :class="{ active: t2Active[pu.key] }" @click="t2Active[pu.key] = !t2Active[pu.key]"
          >{{ pu.label }}</button>
        </div>
        <div class="team-right">
          <span class="team-label">Red Team</span>
          <div class="team-score">{{ t2Score.toLocaleString() }}</div>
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
        <p>Loading board…</p>
      </div>

      <div v-else class="board" :style="{ '--cols': sets.length }">
        <!-- Set name headers -->
        <div v-for="set in sets" :key="'h'+set.id" class="cell cat-header">
          {{ set.name }}
        </div>

        <!-- 5 rows: 100–500 pts -->
        <template v-for="pos in 5" :key="'r'+pos">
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
    </div>

    <!-- ── Question Modal ─────────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showQ" class="v-modal-bg img-backdrop" @click.self="closeAll">
          <div class="img-modal">
            <div class="img-modal-bar">
              <div class="img-modal-meta">
                <span class="modal-cat">{{ active?.setName }}</span>
                <span class="modal-pts-pill">{{ active?.position * 100 }} pts</span>
                <span v-if="active?.question" class="modal-hint">{{ active.question }}</span>
              </div>
              <button class="v-close" @click="closeAll"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="img-area">
              <img v-if="active?.image" :src="active.image" class="main-img" alt="question image" />
              <div v-else class="no-img">
                <i class="bi bi-image" style="font-size:3rem;color:#334155"></i>
                <p class="q-text-only">{{ active?.question }}</p>
              </div>
            </div>
            <div class="img-modal-foot">
              <button class="reveal-btn" @click="showQ=false; showA=true">
                Reveal Answer <i class="bi bi-eye-fill"></i>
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
                <span class="modal-pts-pill">{{ active?.position * 100 }} pts</span>
              </div>
              <button class="v-close" @click="closeAll"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="ans-area">
              <div class="ans-img-wrap">
                <img v-if="active?.image" :src="active.image" class="ans-img" alt="" />
              </div>
              <div class="ans-overlay">
                <div class="ans-label">Answer</div>
                <div class="ans-text">{{ active?.answer }}</div>
              </div>
            </div>
            <div class="img-modal-foot answer-btns">
              <button class="ans-btn ans-blue" @click="mark('t1')">
                <i class="bi bi-check-circle-fill"></i> Blue Team
              </button>
              <button class="ans-btn ans-wrong" @click="mark('wrong')">
                <i class="bi bi-x-circle-fill"></i> Wrong
              </button>
              <button class="ans-btn ans-red" @click="mark('t2')">
                <i class="bi bi-check-circle-fill"></i> Red Team
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { supabase } from '../lib/supabase'

const route  = useRoute()
const quizId = route.params.id

const POWERUPS = [
  { key: 'swap',   label: 'Swap' },
  { key: 'x2',    label: '2× pts' },
  { key: 'x3',    label: '3 tries' },
  { key: 'block', label: 'Block' },
  { key: 'ban',   label: 'Ban' },
  { key: 'steal', label: 'Steal' },
]

const loading  = ref(true)
const quizName = ref('')
const sets      = ref([])
const questions = ref([])
const t1Score   = ref(0)
const t2Score   = ref(0)
const t1Active  = reactive({})
const t2Active  = reactive({})
const questionStates = reactive({})

const showQ  = ref(false)
const showA  = ref(false)
const active = ref(null)

function getQ(setId, position) {
  return questions.value.find(q => q.set_id === setId && q.position === position) ?? null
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

function openQ(setId, pos) {
  const q = getQ(setId, pos)
  if (!q || questionStates[q.id]) return
  active.value = q
  showQ.value  = true
}

function mark(team) {
  if (!active.value) return
  questionStates[active.value.id] = team
  const pts = active.value.position * 100
  if (team === 't1') t1Score.value += pts
  if (team === 't2') t2Score.value += pts
  closeAll()
}

function closeAll() {
  showQ.value  = false
  showA.value  = false
  active.value = null
}

function adjustScore(team, delta) {
  if (team === 't1') t1Score.value += delta
  else t2Score.value += delta
}

onMounted(async () => {
  const [{ data: quizRow }, { data: qsData }] = await Promise.all([
    supabase.from('quizzes').select('name').eq('id', quizId).single(),
    supabase.from('quiz_sets').select('set_id').eq('quiz_id', quizId),
  ])

  quizName.value = quizRow?.name ?? ''
  if (!qsData?.length) { loading.value = false; return }

  const setIds = qsData.map(r => r.set_id)

  const [{ data: setsData }, { data: qData }] = await Promise.all([
    supabase.from('sets').select('id, name').in('id', setIds).order('name'),
    supabase.from('questions').select('*').in('set_id', setIds).order('position'),
  ])

  const setMap = Object.fromEntries((setsData || []).map(s => [s.id, s.name]))
  sets.value      = setsData || []
  questions.value = (qData || []).map(q => ({ ...q, setName: setMap[q.set_id] ?? '' }))

  loading.value = false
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
}

.team {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  padding: 6px 10px;
  border-radius: var(--radius);
}
.team-blue { background: rgba(59,130,246,.08); border: 1px solid rgba(59,130,246,.2); justify-content: flex-start; }
.team-red  { background: rgba(239,68,68,.08);  border: 1px solid rgba(239,68,68,.2);  justify-content: flex-end; }

.team-left, .team-right { display: flex; flex-direction: column; align-items: center; min-width: 90px; }

.team-label { font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
.team-blue .team-label { color: var(--blue); }
.team-red  .team-label { color: var(--red); }

.team-score { font-family: 'Bebas Neue', sans-serif; font-size: 2rem; line-height: 1.1; color: #fff; }

.score-btns { display: flex; gap: 4px; margin-top: 2px; }
.score-btns button {
  background: rgba(255,255,255,.06); border: 1px solid var(--border); border-radius: 6px;
  color: var(--muted); font-size: .7rem; padding: 2px 6px; cursor: pointer; transition: all .15s;
}
.score-btns button:hover { background: rgba(255,255,255,.12); color: #fff; }

.powerups { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; }
.pu {
  background: rgba(255,255,255,.04); border: 1px solid var(--border); border-radius: 6px;
  color: var(--muted); font-size: .68rem; padding: 3px 7px; cursor: pointer; transition: all .15s; white-space: nowrap;
}
.pu:hover { border-color: rgba(255,255,255,.2); color: #fff; }
.team-blue .pu.active { background: rgba(59,130,246,.2); border-color: var(--blue); color: var(--blue); }
.team-red  .pu.active { background: rgba(239,68,68,.2);  border-color: var(--red);  color: var(--red); }

.board-title { display: flex; align-items: center; justify-content: center; min-width: 120px; padding: 0 12px; }
.quiz-name { font-family: 'Bebas Neue', sans-serif; font-size: 1.2rem; letter-spacing: .1em; color: var(--gold); text-align: center; }

.board-wrap { flex: 1; overflow: auto; padding: 8px; }
.board-loading { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; color: var(--muted); }

.board {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(100px, 1fr));
  grid-auto-rows: 1fr;
  gap: 5px;
  height: 100%;
  min-height: 400px;
}

.cell { border-radius: 8px; display: flex; align-items: center; justify-content: center; text-align: center; overflow: hidden; transition: filter .15s, transform .1s; }
.cat-header {
  background: linear-gradient(160deg, #0d1547, #1a2870);
  border: 1px solid rgba(255,255,255,.1);
  color: #fff; font-weight: 700; font-size: clamp(.65rem, 1.1vw, .95rem);
  text-transform: uppercase; letter-spacing: .06em; padding: 8px 6px; grid-row: 1;
}
.cell-q { cursor: pointer; }
.cell-open { background: linear-gradient(160deg, #1a2d9e, #2540cc); border: 1px solid rgba(255,255,255,.08); }
.cell-open:hover { filter: brightness(1.2); transform: scale(1.02); }
.cell-t1   { background: rgba(59,130,246,.18); border: 1px solid rgba(59,130,246,.35); cursor: default; }
.cell-t2   { background: rgba(239,68,68,.18);  border: 1px solid rgba(239,68,68,.35);  cursor: default; }
.cell-wrong { background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.05); cursor: default; }
.cell-empty { background: rgba(255,255,255,.02); border: 1px dashed rgba(255,255,255,.05); cursor: default; }

.pts-val { font-family: 'Bebas Neue', sans-serif; font-size: clamp(1.4rem, 3.5vw, 2.6rem); color: var(--gold); text-shadow: 0 0 20px rgba(245,197,24,.25); line-height: 1; }
.check-t1    { font-size: clamp(1.2rem, 2.5vw, 2rem); color: var(--blue); }
.check-t2    { font-size: clamp(1.2rem, 2.5vw, 2rem); color: var(--red); }
.check-wrong { font-size: clamp(1.2rem, 2.5vw, 2rem); color: #374151; }

.img-backdrop { align-items: center; justify-content: center; }
.img-modal {
  width: min(900px, 96vw); max-height: 92vh; background: #080c1e;
  border: 1px solid rgba(255,255,255,.1); border-radius: 18px;
  display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 32px 100px rgba(0,0,0,.8);
}
.img-modal-bar { display: flex; align-items: center; justify-content: space-between; padding: .75rem 1.1rem; border-bottom: 1px solid rgba(255,255,255,.07); flex-shrink: 0; }
.img-modal-meta { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
.modal-cat { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: var(--gold); }
.modal-pts-pill { background: rgba(245,197,24,.12); border: 1px solid rgba(245,197,24,.25); border-radius: 20px; padding: 2px 10px; font-size: .72rem; font-weight: 700; color: var(--gold); }
.modal-hint { font-size: .78rem; color: var(--muted); font-style: italic; }

.img-area { flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #04060f; min-height: 0; }
.main-img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.no-img { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 3rem; }
.q-text-only { font-size: clamp(1.4rem, 3vw, 2.2rem); font-weight: 700; color: #fff; text-align: center; }

.img-modal-foot { padding: .85rem 1.1rem; border-top: 1px solid rgba(255,255,255,.07); display: flex; gap: .5rem; flex-shrink: 0; }
.reveal-btn { flex: 1; background: var(--gold); color: #000; border: none; border-radius: 10px; padding: .75rem 2rem; font-size: 1rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: .5rem; transition: opacity .15s; }
.reveal-btn:hover { opacity: .88; }

.ans-area { flex: 1; display: flex; min-height: 0; background: #04060f; }
.ans-img-wrap { flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; border-right: 1px solid rgba(255,255,255,.07); }
.ans-img { max-width: 100%; max-height: 100%; object-fit: contain; filter: brightness(.55); }
.ans-overlay { width: 300px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2rem 1.5rem; gap: .6rem; }
.ans-label { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: var(--muted); }
.ans-text { font-size: clamp(1.3rem, 2.5vw, 2rem); font-weight: 800; color: var(--green); text-align: center; line-height: 1.3; }

.answer-btns { justify-content: stretch; }
.ans-btn { flex: 1; border: none; border-radius: 10px; padding: .75rem .5rem; font-weight: 700; font-size: .9rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: .4rem; transition: filter .15s, transform .1s; }
.ans-btn:hover  { filter: brightness(1.15); }
.ans-btn:active { transform: scale(.97); }
.ans-blue  { background: var(--blue); color: #fff; }
.ans-red   { background: var(--red);  color: #fff; }
.ans-wrong { background: #1e2535; color: #6b7280; border: 1px solid #374151; }

.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
