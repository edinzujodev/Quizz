// Only follow in-app paths after login, never other sites ("//evil.com", "https://...").
export function safeRedirect(target, fallback = '/admin') {
  if (typeof target !== 'string') return fallback
  if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\'))
    return fallback
  return target
}
