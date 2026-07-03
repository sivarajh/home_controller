import type { HAConfig } from './types'

const STORAGE_KEY = 'home-controller-config'

// Optional build-time defaults, injected from CI secrets (see the GitHub
// Pages workflow). Anything set here ends up in the shipped JS bundle, so
// only use VITE_HA_TOKEN on a deployment that isn't publicly reachable.
const ENV_URL = (import.meta.env.VITE_HA_URL as string | undefined)?.trim()
const ENV_TOKEN = (import.meta.env.VITE_HA_TOKEN as string | undefined)?.trim()

export function loadConfig(): HAConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as HAConfig
      if (parsed.url && parsed.token) return parsed
    }
  } catch {
    // fall through to env defaults
  }
  if (ENV_URL && ENV_TOKEN) return { url: ENV_URL, token: ENV_TOKEN }
  return null
}

/** Prefill for the setup form when only some env defaults are provided. */
export function envPrefill(): HAConfig | null {
  if (!ENV_URL) return null
  return { url: ENV_URL, token: ENV_TOKEN ?? '' }
}

export function saveConfig(config: HAConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function clearConfig(): void {
  localStorage.removeItem(STORAGE_KEY)
}
