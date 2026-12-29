import { db } from './db'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// Asks our API for a one-off upload link, sends the file straight to storage
// and returns its public URL.
export async function uploadImage(file) {
  if (!TYPES.includes(file.type)) throw new Error('Use a PNG, JPG, WebP or GIF image.')
  if (file.size > MAX_BYTES) throw new Error('Image is larger than 5 MB.')

  const { data } = await db.auth.getSession()
  const res = await fetch('/api/upload-url', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token}`,
    },
    body: JSON.stringify({ contentType: file.type }),
  })
  if (!res.ok) throw new Error('Could not start the upload. Try signing in again.')
  const { url, fields, publicUrl } = await res.json()

  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.append(name, value)
  form.append('file', file) // must come last
  const upload = await fetch(url, { method: 'POST', body: form })
  if (!upload.ok) throw new Error('The image could not be uploaded.')
  return publicUrl
}
