import { ref, computed } from 'vue'
import { supabase } from './supabase'

export const user = ref(null)
export const userRole = ref(null)
export const authReady = ref(false)

export const isSuperAdmin = computed(() => userRole.value === 'super_admin')

// Both signIn() and the auth listener ask for the role; share one request per user.
let roleRequest = null

function loadRole(uid) {
  if (roleRequest?.uid === uid) return roleRequest.promise
  const promise = supabase
    .from('profiles')
    .select('role')
    .eq('id', uid)
    .maybeSingle()
    .then(({ data }) => {
      userRole.value = data?.role ?? 'editor'
    })
  roleRequest = { uid, promise }
  return promise
}

function clearUser() {
  user.value = null
  userRole.value = null
  roleRequest = null
}

export async function initAuth() {
  const { data } = await supabase.auth.getSession()
  user.value = data.session?.user ?? null
  if (user.value) await loadRole(user.value.id)
  authReady.value = true

  supabase.auth.onAuthStateChange((_, session) => {
    // Supabase calls made directly inside this callback can deadlock, so defer them.
    setTimeout(() => {
      if (!session?.user) return clearUser()
      user.value = session.user
      loadRole(session.user.id)
    }, 0)
  })
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  user.value = data.user
  await loadRole(data.user.id)
}

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  return data
}

export async function signOut() {
  await supabase.auth.signOut()
  clearUser()
}
