<template>
  <fieldset class="icons">
    <legend class="f-label">Icon</legend>
    <label
      v-for="(label, name) in THEME_ICONS"
      :key="name"
      class="icon"
      :class="{ on: themeIcon(icon) === name }"
      :title="label"
    >
      <input
        v-model="icon"
        type="radio"
        name="theme-icon"
        class="icon-input"
        :value="name"
        :aria-label="label"
      />
      <i class="bi" :class="`bi-${name}`" aria-hidden="true"></i>
    </label>
  </fieldset>
</template>

<script setup>
import { THEME_ICONS, themeIcon } from '../lib/quizTheme'

const icon = defineModel({ type: String, required: true })
</script>

<style scoped>
.icons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  border: none;
}
.icon {
  position: relative;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: #94a3b8;
  font-size: 1.05rem;
  cursor: pointer;
}
.icon:hover {
  color: #fff;
  border-color: rgba(255, 255, 255, 0.35);
}
.icon.on {
  border-color: var(--gold);
  background: rgba(245, 197, 24, 0.14);
  color: var(--gold);
}
.icon:focus-within {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.icon-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
</style>
