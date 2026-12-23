// Orca keeps localStorage per plugin, so this needs no permission. Without it, Pod only forgets.
export function recall<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key)!) ?? fallback
  } catch {
    return fallback
  }
}
// Whether the value was kept.
export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
