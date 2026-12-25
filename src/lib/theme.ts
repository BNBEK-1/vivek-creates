export type Theme = 'light' | 'dark'
const key = 'vivek.creates.theme'

// Only this two-value preference may persist. The workspace never uses this helper.
export function readTheme(): Theme {
  try {
    // eslint-disable-next-line no-restricted-globals
    return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(theme: Theme) {
  try {
    // eslint-disable-next-line no-restricted-globals
    localStorage.setItem(key, theme)
  } catch {
    // Private browsing may block persistence. The React preference still works.
  }
}
