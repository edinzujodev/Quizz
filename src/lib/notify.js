import { ref } from 'vue'

export const toast = ref(null)
let timer

export function notify(message, type = 'success') {
  clearTimeout(timer)
  toast.value = { message, type }
  timer = setTimeout(
    () => {
      toast.value = null
    },
    type === 'error' ? 6000 : 3500
  )
}

export function notifyError(error, fallback = 'Something went wrong.') {
  notify(error?.message || fallback, 'error')
}
