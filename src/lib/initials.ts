// "Paolo Santos" -> "PS", for avatar fallbacks. Words that do not start with a
// letter, such as "(you)", are skipped.
export function initials(name: string | undefined | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter((part) => /^\p{L}/u.test(part))
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
