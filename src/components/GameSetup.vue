<template>
  <form class="setup" @submit.prevent="$emit('start', { language, names: names.slice(0, count) })">
    <RouterLink to="/" class="setup-back">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ t.back }}
    </RouterLink>
    <div class="setup-quiz">{{ quizName }}</div>

    <div class="segments" role="group" :aria-label="t.language">
      <button
        v-for="l in LANGUAGES"
        :key="l.code"
        type="button"
        class="segment"
        :class="{ on: language === l.code }"
        :aria-pressed="language === l.code"
        :lang="l.code"
        @click="setLanguage(l.code)"
      >
        {{ l.name }}
      </button>
    </div>

    <h2 class="setup-label">{{ t.teamCount }}</h2>
    <div class="segments" role="group" :aria-label="t.teamCount">
      <button
        v-for="n in MAX_TEAMS - MIN_TEAMS + 1"
        :key="n"
        type="button"
        class="segment segment-big"
        :class="{ on: count === n + MIN_TEAMS - 1 }"
        :aria-pressed="count === n + MIN_TEAMS - 1"
        @click="count = n + MIN_TEAMS - 1"
      >
        {{ n + MIN_TEAMS - 1 }}
      </button>
    </div>

    <h2 class="setup-label">{{ t.teamNames }}</h2>
    <div class="setup-teams">
      <label v-for="i in count" :key="i" class="setup-team" :style="{ '--c': TEAM_COLORS[i - 1] }">
        <span class="dot">{{ i }}</span>
        <input v-model="names[i - 1]" class="f-input" maxlength="20" :aria-label="t.teamName(i)" />
      </label>
    </div>

    <button type="submit" class="btn-gold start-btn">
      {{ t.start }} <i class="bi bi-play-fill"></i>
    </button>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue'
import { GAME_TEXT, LANGUAGES, TEAM_COLORS, translateTeamName } from '../lib/gameText'
import { MAX_TEAMS, MIN_TEAMS } from '../lib/scoring'

const props = defineProps({
  quizName: { type: String, required: true },
  initialLanguage: { type: String, required: true },
  initialNames: { type: Array, required: true },
})
defineEmits(['start'])

const language = ref(props.initialLanguage)
const count = ref(Math.max(MIN_TEAMS, props.initialNames.length))
const t = computed(() => GAME_TEXT[language.value])

// Names for all four teams are kept, so changing the number does not lose any.
const names = ref(
  Array.from({ length: MAX_TEAMS }, (_, i) => props.initialNames[i] ?? t.value.teams[`t${i + 1}`])
)

function setLanguage(code) {
  language.value = code
  names.value = names.value.map((name, i) => translateTeamName(name, `t${i + 1}`, code))
}
</script>

<style scoped>
.setup {
  width: min(560px, 94vw);
  max-height: 94vh;
  overflow: auto;
  padding: 2rem;
  background: linear-gradient(170deg, #111a4a, #080c1e 60%);
  border: 1px solid rgba(245, 197, 24, 0.3);
  border-radius: 22px;
  box-shadow: 0 32px 100px rgba(0, 0, 0, 0.8);
  text-align: center;
}
.setup-back {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: fit-content;
  margin-bottom: 1rem;
  color: #94a3b8;
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
}
.setup-back:hover {
  color: #fff;
}
.setup-quiz {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.4rem;
  line-height: 1.1;
  letter-spacing: 0.06em;
  color: var(--gold);
  margin-bottom: 1.1rem;
}
.setup-label {
  margin: 1.4rem 0 0.6rem;
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
}
.segments {
  display: flex;
  gap: 0.5rem;
}
.segment {
  flex: 1;
  padding: 0.6rem;
  background: rgba(255, 255, 255, 0.06);
  border: 2px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  color: #cbd5e1;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
}
.segment:hover {
  border-color: rgba(255, 255, 255, 0.35);
}
.segment.on {
  background: rgba(245, 197, 24, 0.14);
  border-color: var(--gold);
  color: var(--gold);
}
.segment-big {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2rem;
  line-height: 1.1;
}
.setup-teams {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.6rem;
}
.setup-team {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.setup-team .f-input {
  font-size: 1rem;
  font-weight: 600;
}
.dot {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--c);
  color: #fff;
  font-weight: 800;
}
.start-btn {
  width: 100%;
  margin-top: 1rem;
  padding: 0.9rem;
  font-size: 1.15rem;
}
</style>
