import type { HAEntity, ServiceCall } from './types'

interface HAMessage {
  id?: number
  type: string
  [key: string]: unknown
}

interface PendingRequest {
  resolve: (result: unknown) => void
  reject: (error: Error) => void
}

export interface HAClientEvents {
  onStatusChange: (
    status: 'connecting' | 'authenticating' | 'connected' | 'disconnected' | 'error',
    detail?: string,
  ) => void
  onStates: (entities: HAEntity[]) => void
  onStateChanged: (entity: HAEntity) => void
}

/**
 * Minimal Home Assistant WebSocket API client.
 * Protocol: https://developers.home-assistant.io/docs/api/websocket
 */
export class HAClient {
  private ws: WebSocket | null = null
  private msgId = 1
  private pending = new Map<number, PendingRequest>()
  private closedByUser = false
  private fatalError = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectDelay = 1000

  private url: string
  private token: string
  private events: HAClientEvents

  constructor(url: string, token: string, events: HAClientEvents) {
    this.url = url
    this.token = token
    this.events = events
  }

  connect(): void {
    this.closedByUser = false
    this.open()
  }

  disconnect(): void {
    this.closedByUser = true
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.ws?.close()
    this.ws = null
  }

  private wsUrl(): string {
    const base = this.url.replace(/\/+$/, '')
    return base.replace(/^http/, 'ws') + '/api/websocket'
  }

  private open(): void {
    this.events.onStatusChange('connecting')
    let ws: WebSocket
    try {
      ws = new WebSocket(this.wsUrl())
    } catch {
      this.events.onStatusChange('error', 'Invalid Home Assistant URL')
      return
    }
    this.ws = ws

    ws.onmessage = (ev) => this.handleMessage(JSON.parse(ev.data as string))
    ws.onerror = () => {
      // onclose fires after onerror; reconnect logic lives there.
    }
    ws.onclose = () => {
      this.pending.forEach((p) => p.reject(new Error('Connection closed')))
      this.pending.clear()
      if (this.fatalError) return // keep the error status visible
      if (this.closedByUser) {
        this.events.onStatusChange('disconnected')
        return
      }
      this.events.onStatusChange('disconnected', 'Reconnecting…')
      this.reconnectTimer = setTimeout(() => this.open(), this.reconnectDelay)
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000)
    }
  }

  private handleMessage(msg: HAMessage): void {
    switch (msg.type) {
      case 'auth_required':
        this.events.onStatusChange('authenticating')
        this.ws?.send(JSON.stringify({ type: 'auth', access_token: this.token }))
        break

      case 'auth_ok':
        this.reconnectDelay = 1000
        this.events.onStatusChange('connected')
        void this.bootstrap()
        break

      case 'auth_invalid':
        this.closedByUser = true // don't retry a bad token
        this.fatalError = true
        this.events.onStatusChange('error', 'Invalid access token')
        this.ws?.close()
        break

      case 'result': {
        const req = this.pending.get(msg.id as number)
        if (!req) break
        this.pending.delete(msg.id as number)
        if (msg.success) {
          req.resolve(msg.result)
        } else {
          const err = msg.error as { message?: string } | undefined
          req.reject(new Error(err?.message ?? 'Request failed'))
        }
        break
      }

      case 'event': {
        const event = msg.event as {
          event_type: string
          data: { new_state: HAEntity | null }
        }
        if (event.event_type === 'state_changed' && event.data.new_state) {
          this.events.onStateChanged(event.data.new_state)
        }
        break
      }
    }
  }

  private async bootstrap(): Promise<void> {
    try {
      await this.send({ type: 'subscribe_events', event_type: 'state_changed' })
      const states = (await this.send({ type: 'get_states' })) as HAEntity[]
      this.events.onStates(states)
    } catch (e) {
      this.events.onStatusChange('error', (e as Error).message)
    }
  }

  private send(msg: HAMessage): Promise<unknown> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('Not connected'))
    }
    const id = this.msgId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws!.send(JSON.stringify({ ...msg, id }))
    })
  }

  callService({ domain, service, serviceData, target }: ServiceCall): Promise<unknown> {
    return this.send({
      type: 'call_service',
      domain,
      service,
      service_data: serviceData,
      target,
    })
  }
}
