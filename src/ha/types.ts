export interface HAConfig {
  url: string
  token: string
}

export interface HAEntity {
  entity_id: string
  state: string
  attributes: Record<string, unknown>
  last_changed: string
  last_updated: string
}

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'authenticating'
  | 'connected'
  | 'error'

export interface ServiceCall {
  domain: string
  service: string
  serviceData?: Record<string, unknown>
  target?: { entity_id: string | string[] }
}

/** Domains the dashboard knows how to render and control. */
export const CONTROLLABLE_DOMAINS = [
  'light',
  'switch',
  'fan',
  'climate',
  'cover',
  'media_player',
  'lock',
  'vacuum',
  'scene',
  'script',
] as const

export const SENSOR_DOMAINS = ['sensor', 'binary_sensor'] as const

export function entityDomain(entityId: string): string {
  return entityId.split('.')[0]
}

export function friendlyName(entity: HAEntity): string {
  return (
    (entity.attributes.friendly_name as string | undefined) ?? entity.entity_id
  )
}
