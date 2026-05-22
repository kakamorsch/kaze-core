import { describe, it, expect } from 'vitest'
import type { H3Event } from 'h3'
import healthHandler from '@/server/api/health.get'

describe('/api/health', () => {
  it('should return 200 status and contain a timestamp', async () => {
    const event = {} as unknown as H3Event
    const response = await Promise.resolve(healthHandler(event))

    expect(response).toHaveProperty('status', 'ok')
    expect(response).toHaveProperty('timestamp')
    expect(typeof response.timestamp).toBe('number')
    expect(response.timestamp).toBeLessThanOrEqual(Date.now())
  })
})
