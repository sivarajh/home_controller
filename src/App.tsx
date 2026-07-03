import { useState } from 'react'
import SetupScreen from './components/SetupScreen'
import Dashboard from './components/Dashboard'
import { useHomeAssistant } from './hooks/useHomeAssistant'
import { envPrefill, loadConfig, saveConfig } from './ha/config'
import type { HAConfig } from './ha/types'
import './App.css'

const STATUS_DOTS: Record<string, string> = {
  connected: 'dot-green',
  connecting: 'dot-yellow',
  authenticating: 'dot-yellow',
  disconnected: 'dot-gray',
  error: 'dot-red',
}

export default function App() {
  const [config, setConfig] = useState<HAConfig | null>(loadConfig)
  const [showSettings, setShowSettings] = useState(false)
  const ha = useHomeAssistant(config)

  const handleSave = (next: HAConfig) => {
    saveConfig(next)
    setConfig(next)
    setShowSettings(false)
  }

  if (!config || showSettings || ha.status === 'error') {
    return (
      <SetupScreen
        initial={config ?? envPrefill()}
        error={ha.status === 'error' ? ha.statusDetail || 'Connection failed' : undefined}
        onSave={handleSave}
        onCancel={config && ha.status !== 'error' ? () => setShowSettings(false) : undefined}
      />
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🏠 Home Controller</h1>
        <div className="header-right">
          <span className={`dot ${STATUS_DOTS[ha.status]}`} />
          <span className="status-text">
            {ha.status === 'connected' ? 'Connected' : ha.statusDetail || ha.status}
          </span>
          <button
            className="btn btn-icon"
            aria-label="Settings"
            onClick={() => setShowSettings(true)}
          >
            ⚙️
          </button>
        </div>
      </header>
      <main>
        {ha.status === 'connected' && ha.entities.size === 0 ? (
          <p className="empty">Loading devices…</p>
        ) : (
          <Dashboard entities={ha.entities} callService={ha.callService} />
        )}
      </main>
    </div>
  )
}
