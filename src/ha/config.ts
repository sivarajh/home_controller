import type { HAConfig } from './types'

const STORAGE_KEY = 'home-controller-config'

export function loadConfig(): HAConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as HAConfig
    if (!parsed.url || !parsed.token) return null
    return parsed
  } catch {
    return null
  }
}

export function saveConfig(config: HAConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function clearConfig(): void {
  localStorage.removeItem(STORAGE_KEY)
}
