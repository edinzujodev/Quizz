import { createApp } from 'vue'
import router from './router'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './style.css'
import App from './App.vue'
import { initAuth } from './lib/auth'

initAuth().then(() => {
  createApp(App).use(router).mount('#app')
})
