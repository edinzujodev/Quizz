import { db } from './db'
import { notifyError } from './notify'

// Bootstrap icon names a host can choose for a quiz theme.
export const THEME_ICONS = {
  stars: 'General',
  snow2: 'Winter',
  gift: 'Celebration',
  balloon: 'Kids',
  film: 'Film and TV',
  'music-note-beamed': 'Music',
  trophy: 'Sport',
  controller: 'Games',
  'globe-europe-africa': 'Geography',
  bank: 'History',
  palette: 'Art',
  tree: 'Nature',
  'cup-hot': 'Food and drink',
  lightbulb: 'Science',
}
export const DEFAULT_ICON = 'stars'

export const themeIcon = (icon) => (Object.hasOwn(THEME_ICONS, icon ?? '') ? icon : DEFAULT_ICON)

// Runs after save_quiz. Returns false if only the theme could not be saved.
export async function saveTheme(quizId, theme, icon) {
  const text = theme.trim()
  const { error } = await db
    .from('quizzes')
    .update({ theme: text || null, icon: text ? themeIcon(icon) : null })
    .eq('id', quizId)
  if (error) notifyError(null, 'The quiz was saved, but its theme was not.')
  return !error
}
