import { useMemo, useState } from 'react'
import type { HAEntity, ServiceCall } from '../ha/types'
import { CONTROLLABLE_DOMAINS, SENSOR_DOMAINS, entityDomain, friendlyName } from '../ha/types'
import DeviceCard from './DeviceCard'
import { domainIcon } from './icons'

interface Props {
  entities: Map<string, HAEntity>
  callService: (call: ServiceCall) => Promise<void>
}

const DOMAIN_LABELS: Record<string, string> = {
  light: 'Lights',
  switch: 'Switches',
  fan: 'Fans',
  climate: 'Climate',
  cover: 'Covers',
  media_player: 'Media',
  lock: 'Locks',
  vacuum: 'Vacuums',
  scene: 'Scenes',
  script: 'Scripts',
  sensor: 'Sensors',
  binary_sensor: 'Sensors',
}

const ALL_DOMAINS: readonly string[] = [...CONTROLLABLE_DOMAINS, ...SENSOR_DOMAINS]

export default function Dashboard({ entities, callService }: Props) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>('all')

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const byDomain = new Map<string, HAEntity[]>()
    for (const entity of entities.values()) {
      const domain = entityDomain(entity.entity_id)
      if (!ALL_DOMAINS.includes(domain)) continue
      if (q && !friendlyName(entity).toLowerCase().includes(q) && !entity.entity_id.includes(q))
        continue
      const key = domain === 'binary_sensor' ? 'sensor' : domain
      if (filter !== 'all' && key !== filter) continue
      const list = byDomain.get(key) ?? []
      list.push(entity)
      byDomain.set(key, list)
    }
    for (const list of byDomain.values()) {
      list.sort((a, b) => friendlyName(a).localeCompare(friendlyName(b)))
    }
    // Controllable domains first, sensors last.
    const order = [...CONTROLLABLE_DOMAINS, 'sensor']
    return order
      .filter((d) => byDomain.has(d))
      .map((d) => ({ domain: d, entities: byDomain.get(d)! }))
  }, [entities, search, filter])

  const availableFilters = useMemo(() => {
    const present = new Set<string>()
    for (const entity of entities.values()) {
      const domain = entityDomain(entity.entity_id)
      if (ALL_DOMAINS.includes(domain)) {
        present.add(domain === 'binary_sensor' ? 'sensor' : domain)
      }
    }
    return [...CONTROLLABLE_DOMAINS, 'sensor'].filter((d) => present.has(d))
  }, [entities])

  return (
    <div className="dashboard">
      <div className="toolbar">
        <input
          type="search"
          className="search"
          placeholder="Search devices…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="filter-chips">
        <button
          className={`chip ${filter === 'all' ? 'chip-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        {availableFilters.map((d) => (
          <button
            key={d}
            className={`chip ${filter === d ? 'chip-active' : ''}`}
            onClick={() => setFilter(filter === d ? 'all' : d)}
          >
            {domainIcon(d)} {DOMAIN_LABELS[d]}
          </button>
        ))}
      </div>
      {groups.length === 0 && (
        <p className="empty">No devices match. Try a different search or filter.</p>
      )}
      {groups.map(({ domain, entities: list }) => (
        <section key={domain} className="domain-section">
          <h2>
            {domainIcon(domain)} {DOMAIN_LABELS[domain]}{' '}
            <span className="count">{list.length}</span>
          </h2>
          <div className="card-grid">
            {list.map((entity) => (
              <DeviceCard key={entity.entity_id} entity={entity} callService={callService} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
