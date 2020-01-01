import { ref, computed } from 'vue'
import { supabase } from './supabase'

export const user      = ref(null)
export const userRole  = ref(null)
export const authReady = ref(false)

export const isSuperAdmin = computed(() => userRole.value === 'super_admin')

async function fetchRole(uid) {
  const { data } = await supabase.from('profiles').select('role').eq('id', uid).single()
  userRole.value = data?.role ?? 'editor'
}

export async function initAuth() {
  const { data } = await supabase.auth.getSession()
  user.value = data.session?.user ?? null
  if (user.value) await fetchRole(user.value.id)
  authReady.value = true

  supabase.auth.onAuthStateChange(async (_, session) => {
    user.value = session?.user ?? null
    if (user.value) await fetchRole(user.value.id)
    else userRole.value = null
  })
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  user.value = data.user
  await fetchRole(data.user.id)
}

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  return data
}

export async function signOut() {
  await supabase.auth.signOut()
  user.value     = null
  userRole.value = null
}
