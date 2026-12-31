<template>
  <div class="picture">
    <label
      class="drop"
      :class="{ over: dragging, filled: image && !broken }"
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
    >
      <img v-if="image && !broken" :src="image" alt="" @error="broken = true" />
      <span v-else class="empty" :class="{ broken }">
        <i class="bi" :class="broken ? 'bi-exclamation-triangle' : 'bi-image'"></i>
        {{ broken ? 'This picture does not load' : 'Add a picture' }}
      </span>
      <span v-if="uploading" class="busy"><span class="spinner"></span></span>
      <input
        type="file"
        class="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        :aria-label="`${image ? 'Change' : 'Add'} picture for ${label}`"
        :disabled="uploading"
        @change="onPick"
      />
    </label>
    <div class="actions">
      <button type="button" class="text-btn" @click="showLink = !showLink">
        {{ showLink ? 'Hide link' : image ? 'Edit link' : 'Use a link' }}
      </button>
      <button v-if="image" type="button" class="text-btn" @click="image = ''">Remove</button>
    </div>
    <input
      v-if="showLink"
      v-model.trim="image"
      class="f-input link"
      maxlength="500"
      placeholder="https://…"
      :aria-label="`Picture link for ${label}`"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { notifyError } from '../lib/notify'
import { uploadImage } from '../lib/storage'

defineProps({ label: { type: String, required: true } })
const image = defineModel('image', { type: String, required: true })
const uploading = defineModel('uploading', { type: Boolean, default: false })

const dragging = ref(false)
const showLink = ref(false)
const broken = ref(false)
watch(image, () => (broken.value = false))

async function upload(file) {
  if (!file || uploading.value) return
  uploading.value = true
  try {
    image.value = await uploadImage(file)
  } catch (e) {
    notifyError(e, 'Upload failed.')
  } finally {
    uploading.value = false
  }
}

function onPick(event) {
  const file = event.target.files[0]
  event.target.value = ''
  upload(file)
}

function onDrop(event) {
  dragging.value = false
  upload(event.dataTransfer.files[0])
}
</script>

<style scoped>
.drop {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #0a0f28;
  border: 2px dashed rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  cursor: pointer;
}
.drop.filled {
  border: none;
}
.drop:hover,
.drop.over {
  border-color: var(--gold);
}
.drop:focus-within {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.drop img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.file {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
.empty {
  display: grid;
  justify-items: center;
  gap: 0.3rem;
  padding: 0.5rem;
  color: var(--muted);
  font-size: 0.85rem;
  text-align: center;
}
.empty .bi {
  font-size: 1.5rem;
}
.empty.broken {
  color: #fca5a5;
}
.busy {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(6, 9, 26, 0.7);
}
.actions {
  display: flex;
  justify-content: space-between;
  margin-top: 0.4rem;
}
.link {
  margin-top: 0.4rem;
}
</style>
