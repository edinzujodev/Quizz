import { ref } from 'vue'

export const toast = ref(null)
let timer

function show(next, ms) {
  closeToast()
  toast.value = next
  timer = setTimeout(closeToast, ms)
}

export function notify(message, type = 'success') {
  show({ message, type }, type === 'error' ? 6000 : 3500)
}

export function notifyError(error, fallback = 'Something went wrong.') {
  notify(error?.message || fallback, 'error')
}

// Shows a message with an Undo button. `commit` does the real work, and only runs
// once the message goes away without Undo being pressed.
export function notifyUndo(message, { undo, commit }) {
  show({ message, type: 'success', undo, commit }, 7000)
}

export function undoToast() {
  const { undo } = toast.value
  clearTimeout(timer)
  toast.value = null
  undo()
}

// Resolves when the work that was waiting for a possible Undo is done.
export async function closeToast() {
  clearTimeout(timer)
  const commit = toast.value?.commit
  toast.value = null
  await commit?.()
}
