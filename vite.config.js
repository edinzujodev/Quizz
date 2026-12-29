import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import generateSet from './scripts/generate-set-plugin.js'

export default defineConfig({
  plugins: [vue(), generateSet()],
})
