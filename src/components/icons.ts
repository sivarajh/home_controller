const DOMAIN_ICONS: Record<string, string> = {
  light: '💡',
  switch: '🔌',
  fan: '🌀',
  climate: '🌡️',
  cover: '🪟',
  media_player: '📺',
  lock: '🔒',
  vacuum: '🧹',
  scene: '🎬',
  script: '📜',
  sensor: '📈',
  binary_sensor: '🔔',
}

export function domainIcon(domain: string): string {
  return DOMAIN_ICONS[domain] ?? '📦'
}
