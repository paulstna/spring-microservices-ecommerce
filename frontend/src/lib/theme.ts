import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

/** Same key the pre-paint script in index.html reads, so the first frame is already right. */
const STORAGE_KEY = 'voltaje-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

function stored(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

/** The explicit choice if there is one, otherwise whatever the OS asks for. */
function resolve(): Theme {
  return stored() ?? (media().matches ? 'dark' : 'light')
}

function apply(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

const listeners = new Set<() => void>()
function emit() {
  apply(resolve())
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const mq = media()
  // follow the OS live, but only while the user hasn't picked a theme
  const onSystem = () => {
    if (!stored()) emit()
  }
  mq.addEventListener('change', onSystem)
  return () => {
    listeners.delete(listener)
    mq.removeEventListener('change', onSystem)
  }
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // private mode: the toggle still works for this page view
  }
  apply(theme)
  listeners.forEach((l) => l())
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
    () => 'light',
  )
}
