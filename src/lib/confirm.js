import { reactive } from 'vue'

// State of the one confirmation window, shown by ConfirmDialog.vue.
export const confirmState = reactive({ open: false, title: '', text: '', action: '' })
let resolveCurrent = null

// Asks the user and resolves to true or false:
// if (!(await askConfirm({ title: 'Delete this?', action: 'Delete' }))) return
export function askConfirm({ title, text = '', action }) {
  answerConfirm(false) // only one question at a time
  Object.assign(confirmState, { open: true, title, text, action })
  return new Promise((resolve) => {
    resolveCurrent = resolve
  })
}

export function answerConfirm(yes) {
  confirmState.open = false
  resolveCurrent?.(yes)
  resolveCurrent = null
}

export const askDiscard = () =>
  askConfirm({
    title: 'Discard your changes?',
    text: 'What you changed here has not been saved.',
    action: 'Discard',
  })
