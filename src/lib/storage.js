import { supabase } from './supabase'
import { user } from './auth'

const BUCKET = 'question-images'
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// Uploads into the signed-in user's folder and returns the public URL.
export async function uploadImage(file) {
  if (!TYPES.includes(file.type)) throw new Error('Use a PNG, JPG, WebP or GIF image.')
  if (file.size > MAX_BYTES) throw new Error('Image is larger than 5 MB.')

  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${user.value.id}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file)
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
