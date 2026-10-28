<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand"><span class="brand-q">Q</span>uizzCo</div>
      <p class="login-sub">Create an account</p>

      <form class="login-form" @submit.prevent="submit">
        <div class="field">
          <label class="f-label">Email</label>
          <input
            v-model="email"
            type="email"
            class="f-input"
            placeholder="you@example.com"
            autocomplete="email"
            required
          />
        </div>
        <div class="field">
          <label class="f-label">Password</label>
          <input
            v-model="password"
            type="password"
            class="f-input"
            placeholder="min. 6 characters"
            autocomplete="new-password"
            minlength="6"
            required
          />
        </div>

        <div v-if="error" class="error-msg">
          <i class="bi bi-exclamation-circle-fill"></i> {{ error }}
        </div>

        <div v-if="done" class="success-msg">
          <i class="bi bi-check-circle-fill"></i>
          Account created! Check your email to confirm, then
          <RouterLink to="/login">sign in</RouterLink>.
        </div>

        <button v-if="!done" type="submit" class="btn-gold submit-btn" :disabled="loading">
          <span v-if="loading" class="mini-spin"></span>
          Create Account
        </button>
      </form>

      <p class="switch-link">
        Already have an account? <RouterLink to="/login">Sign in</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { signUp } from '../lib/auth'

const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const done = ref(false)

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await signUp(email.value, password.value)
    done.value = true
  } catch (e) {
    error.value = e.message ?? 'Sign up failed.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  height: calc(100vh - 52px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.login-card {
  background: #0d1230;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 2.5rem 2rem;
  width: min(400px, 100%);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);
}

.login-brand {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.2rem;
  letter-spacing: 0.1em;
  color: #fff;
  text-align: center;
  margin-bottom: 0.2rem;
}
.brand-q {
  color: var(--gold);
}

.login-sub {
  text-align: center;
  color: var(--muted);
  font-size: 0.85rem;
  margin-bottom: 2rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.field {
  display: flex;
  flex-direction: column;
}

.error-msg {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  color: #f87171;
  padding: 0.6rem 0.9rem;
  font-size: 0.84rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.success-msg {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 8px;
  color: var(--green);
  padding: 0.6rem 0.9rem;
  font-size: 0.84rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.success-msg a {
  color: var(--gold);
}

.submit-btn {
  width: 100%;
  padding: 0.75rem;
  font-size: 1rem;
  margin-top: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.switch-link {
  text-align: center;
  margin-top: 1.4rem;
  font-size: 0.83rem;
  color: var(--muted);
}
.switch-link a {
  color: var(--gold);
  text-decoration: none;
}

.mini-spin {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(0, 0, 0, 0.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
