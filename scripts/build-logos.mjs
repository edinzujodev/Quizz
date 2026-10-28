// Generates the self-hosted brand logos used by supabase/seed.sql.
// Run: node scripts/build-logos.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import * as icons from 'simple-icons'

const brands = ['apple', 'nike', 'google', 'netflix', 'spotify']
const out = new URL('../public/seed/logos/', import.meta.url)
mkdirSync(out, { recursive: true })

for (const name of brands) {
  const icon = icons[`si${name[0].toUpperCase()}${name.slice(1)}`]
  if (!icon) throw new Error(`No icon for ${name}`)
  // white tile so dark logos stay visible on the dark game board
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="16" fill="#fff"/><g transform="translate(24 24) scale(3)"><path fill="#${icon.hex}" d="${icon.path}"/></g></svg>\n`
  writeFileSync(new URL(`${name}.svg`, out), svg)
}
console.log(`Wrote ${brands.length} logos`)
