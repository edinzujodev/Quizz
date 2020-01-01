import { createRouter, createWebHistory } from 'vue-router'
import { user, authReady } from '../lib/auth'
import ListView        from '../views/ListView.vue'
import GameView        from '../views/GameView.vue'
import QuizBuilderView from '../views/QuizBuilderView.vue'
import AdminView       from '../views/AdminView.vue'
import LoginView       from '../views/LoginView.vue'
import SignupView      from '../views/SignupView.vue'

const routes = [
  { path: '/',         component: ListView },
  { path: '/game/:id', component: GameView },
  { path: '/login',    component: LoginView },
  { path: '/signup',   component: SignupView },
  { path: '/builder',  component: QuizBuilderView, meta: { requiresAuth: true } },
  { path: '/admin',    component: AdminView,       meta: { requiresAuth: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  if (!authReady.value) {
    await new Promise(resolve => {
      const stop = setInterval(() => {
        if (authReady.value) { clearInterval(stop); resolve() }
      }, 20)
    })
  }

  if (to.meta.requiresAuth && !user.value) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if ((to.path === '/login' || to.path === '/signup') && user.value) {
    return { path: '/admin' }
  }
})

export default router
