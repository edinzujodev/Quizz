<template>
  <header class="navbar" :class="{ 'navbar-game': route.path.startsWith('/game/') }">
    <RouterLink class="nav-brand" to="/"> <span class="brand-q">Q</span>uizzCo </RouterLink>
    <nav class="nav-links">
      <RouterLink to="/">Play</RouterLink>
      <RouterLink v-if="user" to="/builder">Create Quiz</RouterLink>
      <RouterLink v-if="canGenerate && isSuperAdmin" to="/generate">Generate Quiz</RouterLink>
      <RouterLink v-if="user" to="/admin">
        {{ isSuperAdmin ? 'Admin' : 'My Questions' }}
      </RouterLink>
    </nav>
    <div v-if="user" class="nav-user">
      <span class="user-role-badge" :class="isSuperAdmin ? 'badge-admin' : 'badge-editor'">
        {{ isSuperAdmin ? 'Super Admin' : 'Editor' }}
      </span>
      <span class="user-email">{{ user.email }}</span>
      <button class="btn-ghost btn-sm" @click="logout">
        <i class="bi bi-box-arrow-right"></i> Sign out
      </button>
    </div>
    <div v-else class="nav-guest">
      <RouterLink class="btn-ghost btn-sm" to="/login">Sign in</RouterLink>
      <RouterLink class="btn-gold btn-sm" to="/signup">Sign up</RouterLink>
    </div>
  </header>
  <RouterView />
  <Transition name="toast">
    <div v-if="toast" class="toast-msg" :class="`toast-${toast.type}`" role="status">
      <i
        class="bi"
        :class="toast.type === 'error' ? 'bi-exclamation-circle-fill' : 'bi-check-circle-fill'"
      ></i>
      {{ toast.message }}
      <button v-if="toast.undo" class="toast-undo" @click="undoToast">Undo</button>
    </div>
  </Transition>
  <ConfirmDialog />
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { user, isSuperAdmin, signOut } from './lib/auth'
import { closeToast, toast, undoToast } from './lib/notify'
import { canGenerate } from './lib/generate'
import ConfirmDialog from './components/ConfirmDialog.vue'

const route = useRoute()
const router = useRouter()

async function logout() {
  await closeToast() // finish a delete that could still be undone
  await signOut()
  router.push('/')
}
</script>

<style scoped>
.navbar {
  height: 52px;
  background: #080c1e;
  border-bottom: 1px solid rgba(245, 197, 24, 0.15);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  position: relative;
  z-index: 100;
  flex-shrink: 0;
  gap: 1rem;
}

/* In full screen the game gets the whole screen: first rule for the button, second for F11. */
html:fullscreen .navbar-game {
  display: none;
}
@media (display-mode: fullscreen) {
  .navbar-game {
    display: none;
  }
}

.nav-brand {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.6rem;
  letter-spacing: 0.12em;
  color: #fff;
  text-decoration: none;
  flex-shrink: 0;
}
.brand-q {
  color: var(--gold);
}

.nav-links {
  display: flex;
  gap: 2rem;
  flex: 1;
}

.nav-links a {
  color: var(--muted);
  text-decoration: none;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  transition: color 0.15s;
}
.nav-links a:hover {
  color: #fff;
}
.nav-links a.router-link-active {
  color: var(--gold);
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.user-role-badge {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  border-radius: 20px;
  padding: 2px 8px;
}
.badge-admin {
  background: rgba(245, 197, 24, 0.15);
  color: var(--gold);
  border: 1px solid rgba(245, 197, 24, 0.3);
}
.badge-editor {
  background: rgba(59, 130, 246, 0.12);
  color: var(--blue);
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.user-email {
  font-size: 0.78rem;
  color: var(--muted);
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-guest {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.btn-sm {
  padding: 0.3rem 0.7rem;
  font-size: 0.78rem;
}

@media (max-width: 760px) {
  .navbar {
    gap: 0.8rem;
    padding: 0 1rem;
  }
  .nav-links {
    gap: 1rem;
    min-width: 0;
    overflow-x: auto;
    white-space: nowrap;
  }
  .user-role-badge,
  .user-email {
    display: none;
  }
}
</style>
