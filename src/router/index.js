import { createRouter, createWebHistory } from 'vue-router'
import { user } from '../lib/auth'
import ListView from '../views/ListView.vue'
import GameView from '../views/GameView.vue'
import QuizBuilderView from '../views/QuizBuilderView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'
import SignupView from '../views/SignupView.vue'

const routes = [
  { path: '/', component: ListView },
  { path: '/game/:id', component: GameView },
  { path: '/login', component: LoginView },
  { path: '/signup', component: SignupView },
  { path: '/builder/:id?', component: QuizBuilderView, meta: { requiresAuth: true } },
  { path: '/admin', component: AdminView, meta: { requiresAuth: true } },
  // needs the local dev server, so it is left out of the live site
  ...(import.meta.env.DEV
    ? [
        {
          path: '/generate',
          component: () => import('../views/GenerateView.vue'),
          meta: { requiresAuth: true },
        },
      ]
    : []),
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// main.js waits for initAuth() before mounting, so `user` is already settled here.
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !user.value) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if ((to.path === '/login' || to.path === '/signup') && user.value) {
    return { path: '/admin' }
  }
})

export default router
