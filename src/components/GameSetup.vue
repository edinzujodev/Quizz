<template>
  <form class="setup" @submit.prevent="$emit('start', { language, names: names.slice(0, count) })">
    <header>
      <RouterLink to="/" class="setup-back">
        <i class="bi bi-chevron-left" aria-hidden="true"></i>{{ t.back }}
      </RouterLink>
      <h1 class="setup-quiz">{{ quizName }}</h1>
    </header>

    <section>
      <h2 class="setup-label">{{ t.language }}</h2>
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
    </section>

    <section>
      <h2 class="setup-label">{{ t.teamCount }}</h2>
      <div class="segments" role="group" :aria-label="t.teamCount">
        <button
          v-for="n in MAX_TEAMS - MIN_TEAMS + 1"
          :key="n"
          type="button"
          class="segment"
          :class="{ on: count === n + MIN_TEAMS - 1 }"
          :aria-pressed="count === n + MIN_TEAMS - 1"
          @click="count = n + MIN_TEAMS - 1"
        >
          {{ n + MIN_TEAMS - 1 }}
        </button>
      </div>
    </section>

    <section>
      <h2 class="setup-label">{{ t.teamNames }}</h2>
      <div class="setup-teams">
        <label
          v-for="i in count"
          :key="i"
          class="setup-team"
          :style="{ '--c': TEAM_COLORS[i - 1] }"
        >
          <span class="dot" aria-hidden="true"></span>
          <input v-model="names[i - 1]" maxlength="20" :aria-label="t.teamName(i)" />
        </label>
      </div>
    </section>

    <button type="submit" class="btn-gold start-btn">{{ t.start }}</button>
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
  --gap: 1.5rem;
  --control: 52px;
  width: min(520px, 94vw);
  max-height: 94vh;
  overflow: auto;
  display: grid;
  gap: var(--gap);
  padding: 2rem;
  background: #0f1638;
  border-radius: 24px;
  box-shadow: 0 32px 100px rgba(0, 0, 0, 0.7);
}
.setup-back {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.75rem;
  color: var(--muted);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
}
.setup-back:hover {
  color: #fff;
}
.setup-quiz {
  color: #fff;
  font-size: 1.9rem;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}
.setup-label {
  margin-bottom: 0.6rem;
  color: #cbd5e1;
  font-size: 0.95rem;
  font-weight: 600;
}
/* one shared track, with the chosen option raised in gold */
.segments {
  display: flex;
  gap: 4px;
  padding: 4px;
  height: var(--control);
  background: rgba(255, 255, 255, 0.07);
  border-radius: 14px;
}
.segment {
  flex: 1;
  background: none;
  border: none;
  border-radius: 10px;
  color: #cbd5e1;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}
.segment:hover {
  background: rgba(255, 255, 255, 0.07);
}
.segment.on {
  background: var(--gold);
  color: #111;
}
.setup-teams {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
}
/* the third of three teams gets the whole row */
.setup-team:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}
.setup-team {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  height: var(--control);
  padding: 0 1rem;
  background: color-mix(in srgb, var(--c) 18%, transparent);
  border-radius: 14px;
  cursor: text;
}
.setup-team:focus-within {
  outline: 2px solid var(--c);
}
.setup-team input {
  flex: 1;
  min-width: 0;
  background: none;
  border: none;
  outline: none;
  color: #fff;
  font: inherit;
  font-weight: 600;
}
.dot {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--c);
}
.start-btn {
  height: var(--control);
  border-radius: 14px;
  font-size: 1.05rem;
}
.segment:focus-visible,
.start-btn:focus-visible,
.setup-back:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
@media (max-width: 480px) {
  .setup {
    padding: 1.25rem;
  }
  .setup-teams {
    grid-template-columns: 1fr;
  }
}
</style>
