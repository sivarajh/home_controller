import { useState } from 'react'
import type { HAEntity, ServiceCall } from '../ha/types'
import { entityDomain, friendlyName } from '../ha/types'
import { domainIcon } from './icons'

interface CardProps {
  entity: HAEntity
  callService: (call: ServiceCall) => Promise<void>
}

function isActive(entity: HAEntity): boolean {
  return !['off', 'closed', 'locked', 'idle', 'docked', 'standby', 'unavailable', 'unknown'].includes(
    entity.state,
  )
}

export default function DeviceCard({ entity, callService }: CardProps) {
  const domain = entityDomain(entity.entity_id)
  const unavailable = entity.state === 'unavailable' || entity.state === 'unknown'

  return (
    <div className={`card ${isActive(entity) ? 'card-active' : ''} ${unavailable ? 'card-unavailable' : ''}`}>
      <div className="card-header">
        <span className="card-icon">{domainIcon(domain)}</span>
        <span className="card-name" title={entity.entity_id}>
          {friendlyName(entity)}
        </span>
      </div>
      <CardBody entity={entity} callService={callService} domain={domain} />
    </div>
  )
}

function CardBody({ entity, callService, domain }: CardProps & { domain: string }) {
  switch (domain) {
    case 'light':
      return <LightControls entity={entity} callService={callService} />
    case 'switch':
    case 'fan':
      return <ToggleControls entity={entity} callService={callService} />
    case 'climate':
      return <ClimateControls entity={entity} callService={callService} />
    case 'cover':
      return <CoverControls entity={entity} callService={callService} />
    case 'media_player':
      return <MediaControls entity={entity} callService={callService} />
    case 'lock':
      return <LockControls entity={entity} callService={callService} />
    case 'vacuum':
      return <VacuumControls entity={entity} callService={callService} />
    case 'scene':
    case 'script':
      return <ActivateControls entity={entity} callService={callService} domain={domain} />
    default:
      return <SensorDisplay entity={entity} />
  }
}

function Toggle({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <button
      className={`toggle ${on ? 'toggle-on' : ''}`}
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onChange}
    >
      <span className="toggle-knob" />
    </button>
  )
}

function ToggleControls({ entity, callService }: CardProps) {
  const domain = entityDomain(entity.entity_id)
  const on = entity.state === 'on'
  return (
    <div className="card-controls">
      <span className="state-label">{on ? 'On' : 'Off'}</span>
      <Toggle
        on={on}
        disabled={entity.state === 'unavailable'}
        onChange={() =>
          callService({
            domain,
            service: on ? 'turn_off' : 'turn_on',
            target: { entity_id: entity.entity_id },
          })
        }
      />
    </div>
  )
}

function LightControls({ entity, callService }: CardProps) {
  const on = entity.state === 'on'
  const brightness = entity.attributes.brightness as number | undefined
  const dimmable = brightness !== undefined
  const pct = Math.round(((brightness ?? 0) / 255) * 100)
  // Local value while dragging so the slider doesn't fight incoming state updates.
  const [dragPct, setDragPct] = useState<number | null>(null)

  return (
    <div className="card-controls card-controls-column">
      <div className="card-controls">
        <span className="state-label">
          {on ? (dimmable ? `On · ${dragPct ?? pct}%` : 'On') : 'Off'}
        </span>
        <Toggle
          on={on}
          disabled={entity.state === 'unavailable'}
          onChange={() =>
            callService({
              domain: 'light',
              service: on ? 'turn_off' : 'turn_on',
              target: { entity_id: entity.entity_id },
            })
          }
        />
      </div>
      {on && dimmable && (
        <input
          type="range"
          min={1}
          max={100}
          value={dragPct ?? pct}
          aria-label="Brightness"
          onChange={(e) => setDragPct(Number(e.target.value))}
          onPointerUp={() => {
            if (dragPct === null) return
            void callService({
              domain: 'light',
              service: 'turn_on',
              serviceData: { brightness_pct: dragPct },
              target: { entity_id: entity.entity_id },
            })
            setDragPct(null)
          }}
        />
      )}
    </div>
  )
}

function ClimateControls({ entity, callService }: CardProps) {
  const current = entity.attributes.current_temperature as number | undefined
  const target = entity.attributes.temperature as number | undefined
  const step = (entity.attributes.target_temp_step as number | undefined) ?? 0.5
  const modes = (entity.attributes.hvac_modes as string[] | undefined) ?? []

  const setTemp = (delta: number) => {
    if (target === undefined) return
    void callService({
      domain: 'climate',
      service: 'set_temperature',
      serviceData: { temperature: Math.round((target + delta) / step) * step },
      target: { entity_id: entity.entity_id },
    })
  }

  return (
    <div className="card-controls-column">
      <div className="climate-temps">
        {current !== undefined && <span className="state-label">Now {current}°</span>}
        {target !== undefined && (
          <div className="climate-target">
            <button className="btn btn-round" aria-label="Lower temperature" onClick={() => setTemp(-step)}>
              −
            </button>
            <span className="climate-value">{target}°</span>
            <button className="btn btn-round" aria-label="Raise temperature" onClick={() => setTemp(step)}>
              +
            </button>
          </div>
        )}
      </div>
      {modes.length > 0 && (
        <select
          className="select"
          value={entity.state}
          aria-label="Mode"
          onChange={(e) =>
            callService({
              domain: 'climate',
              service: 'set_hvac_mode',
              serviceData: { hvac_mode: e.target.value },
              target: { entity_id: entity.entity_id },
            })
          }
        >
          {modes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

function CoverControls({ entity, callService }: CardProps) {
  const call = (service: string) =>
    callService({ domain: 'cover', service, target: { entity_id: entity.entity_id } })
  return (
    <div className="card-controls">
      <span className="state-label">{entity.state}</span>
      <div className="btn-group">
        <button className="btn" onClick={() => call('open_cover')}>▲</button>
        <button className="btn" onClick={() => call('stop_cover')}>■</button>
        <button className="btn" onClick={() => call('close_cover')}>▼</button>
      </div>
    </div>
  )
}

function MediaControls({ entity, callService }: CardProps) {
  const playing = entity.state === 'playing'
  const title = entity.attributes.media_title as string | undefined
  const call = (service: string) =>
    callService({ domain: 'media_player', service, target: { entity_id: entity.entity_id } })
  return (
    <div className="card-controls-column">
      <span className="state-label">{title ?? entity.state}</span>
      <div className="btn-group">
        <button className="btn" aria-label="Previous" onClick={() => call('media_previous_track')}>⏮</button>
        <button className="btn" aria-label={playing ? 'Pause' : 'Play'} onClick={() => call('media_play_pause')}>
          {playing ? '⏸' : '▶'}
        </button>
        <button className="btn" aria-label="Next" onClick={() => call('media_next_track')}>⏭</button>
      </div>
    </div>
  )
}

function LockControls({ entity, callService }: CardProps) {
  const locked = entity.state === 'locked'
  return (
    <div className="card-controls">
      <span className="state-label">{entity.state}</span>
      <button
        className="btn"
        onClick={() =>
          callService({
            domain: 'lock',
            service: locked ? 'unlock' : 'lock',
            target: { entity_id: entity.entity_id },
          })
        }
      >
        {locked ? 'Unlock' : 'Lock'}
      </button>
    </div>
  )
}

function VacuumControls({ entity, callService }: CardProps) {
  const cleaning = entity.state === 'cleaning'
  return (
    <div className="card-controls">
      <span className="state-label">{entity.state}</span>
      <button
        className="btn"
        onClick={() =>
          callService({
            domain: 'vacuum',
            service: cleaning ? 'return_to_base' : 'start',
            target: { entity_id: entity.entity_id },
          })
        }
      >
        {cleaning ? 'Dock' : 'Start'}
      </button>
    </div>
  )
}

function ActivateControls({ entity, callService, domain }: CardProps & { domain: string }) {
  return (
    <div className="card-controls">
      <span className="state-label">{domain === 'scene' ? 'Scene' : 'Script'}</span>
      <button
        className="btn"
        onClick={() =>
          callService({ domain, service: 'turn_on', target: { entity_id: entity.entity_id } })
        }
      >
        Run
      </button>
    </div>
  )
}

function SensorDisplay({ entity }: { entity: HAEntity }) {
  const unit = (entity.attributes.unit_of_measurement as string | undefined) ?? ''
  return (
    <div className="card-controls">
      <span className="sensor-value">
        {entity.state}
        {unit && <span className="sensor-unit"> {unit}</span>}
      </span>
    </div>
  )
}
