import { useCallback, useEffect, useRef, useState } from 'react'
import { HAClient } from '../ha/client'
import type { ConnectionStatus, HAConfig, HAEntity, ServiceCall } from '../ha/types'

export interface HomeAssistant {
  status: ConnectionStatus
  statusDetail: string
  entities: Map<string, HAEntity>
  callService: (call: ServiceCall) => Promise<void>
}

export function useHomeAssistant(config: HAConfig | null): HomeAssistant {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [statusDetail, setStatusDetail] = useState('')
  const [entities, setEntities] = useState<Map<string, HAEntity>>(new Map())
  const clientRef = useRef<HAClient | null>(null)

  useEffect(() => {
    if (!config) {
      setStatus('disconnected')
      setEntities(new Map())
      return
    }

    const client = new HAClient(config.url, config.token, {
      onStatusChange: (s, detail) => {
        setStatus(s)
        setStatusDetail(detail ?? '')
      },
      onStates: (states) => {
        setEntities(new Map(states.map((e) => [e.entity_id, e])))
      },
      onStateChanged: (entity) => {
        setEntities((prev) => {
          const next = new Map(prev)
          next.set(entity.entity_id, entity)
          return next
        })
      },
    })
    clientRef.current = client
    client.connect()

    return () => {
      clientRef.current = null
      client.disconnect()
    }
  }, [config])

  const callService = useCallback(async (call: ServiceCall) => {
    await clientRef.current?.callService(call)
  }, [])

  return { status, statusDetail, entities, callService }
}
