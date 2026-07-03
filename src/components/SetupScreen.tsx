import { useState } from 'react'
import type { HAConfig } from '../ha/types'

interface Props {
  initial: HAConfig | null
  error?: string
  onSave: (config: HAConfig) => void
  onCancel?: () => void
}

export default function SetupScreen({ initial, error, onSave, onCancel }: Props) {
  const [url, setUrl] = useState(initial?.url ?? '')
  const [token, setToken] = useState(initial?.token ?? '')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = url.trim().replace(/\/+$/, '')
    const withScheme = /^https?:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`
    onSave({ url: withScheme, token: token.trim() })
  }

  return (
    <div className="setup">
      <div className="setup-card">
        <div className="setup-logo">🏠</div>
        <h1>Home Controller</h1>
        <p className="setup-sub">
          Connect to your Home Assistant instance to control your appliances and
          devices — including everything linked through Google Home.
        </p>
        {error && <div className="setup-error">{error}</div>}
        <form onSubmit={submit}>
          <label>
            Home Assistant URL
            <input
              type="text"
              placeholder="http://homeassistant.local:8123"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </label>
          <label>
            Long-lived access token
            <input
              type="password"
              placeholder="Paste your token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
          </label>
          <p className="setup-hint">
            Create a token in Home Assistant under Profile → Security →
            Long-lived access tokens. If this app is served over HTTPS, your
            Home Assistant URL must also be HTTPS.
          </p>
          <div className="setup-actions">
            {onCancel && (
              <button type="button" className="btn" onClick={onCancel}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary">
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
