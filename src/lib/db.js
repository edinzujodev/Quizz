import { createClient } from '@neon/neon-js/supabase'

// Neon's Supabase-compatible client. Signed-out visitors get an anonymous token,
// so row level security decides what they can read.
export const db = createClient({
  auth: { url: import.meta.env.VITE_NEON_AUTH_URL, allowAnonymous: true },
  dataApi: { url: import.meta.env.VITE_NEON_DATA_API_URL },
})
