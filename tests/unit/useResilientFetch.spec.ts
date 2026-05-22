import { describe, it, expect, vi } from 'vitest'
import { useResilientFetch } from '@/composables/useResilientFetch'

class FetchError extends Error {
  statusCode: number
  constructor(message: string, statusCode: number) {
    super(message)
    this.statusCode = statusCode
  }
}

describe('useResilientFetch', () => {
  it('should not retry on non-5xx errors and throw immediately', async () => {
    const fetcher = vi
      .fn()
      .mockImplementationOnce(() => Promise.reject(new FetchError('Bad Request', 400)))
      .mockResolvedValue({ data: 'ok' })

    const resilient = useResilientFetch({ fetcher, maxRetries: 3, retryDelay: 0 })

    await expect(resilient('/api/test')).rejects.toThrow('Bad Request')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('should not retry on non-error rejections', async () => {
    const fetcher = vi.fn().mockImplementation(() => Promise.reject('string error'))
    const resilient = useResilientFetch({ fetcher, maxRetries: 3, retryDelay: 0 })

    await expect(resilient('/api/test')).rejects.toThrow('string error')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('should return data on successful fetch', async () => {
    const fetcher = vi.fn().mockResolvedValue({ data: 'ok' })
    const resilient = useResilientFetch({ fetcher })

    const result = await resilient('/api/test')
    expect(result).toEqual({ data: 'ok' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('should retry on 5xx errors and eventually succeed', async () => {
    const fetcher = vi
      .fn()
      .mockImplementationOnce(() => Promise.reject(new FetchError('Server Error', 500)))
      .mockImplementationOnce(() => Promise.reject(new FetchError('Server Error', 503)))
      .mockResolvedValue({ data: 'recovered' })

    const resilient = useResilientFetch({ fetcher, maxRetries: 3, retryDelay: 0 })
    const result = await resilient('/api/test')

    expect(result).toEqual({ data: 'recovered' })
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('should throw after max retries exceeded', async () => {
    const fetcher = vi
      .fn()
      .mockImplementation(() => Promise.reject(new FetchError('Server Error', 500)))
    const resilient = useResilientFetch({ fetcher, maxRetries: 2, retryDelay: 0 })

    await expect(resilient('/api/test')).rejects.toThrow('Server Error')
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('should open circuit after consecutive failures and fail fast', async () => {
    const fetcher = vi
      .fn()
      .mockImplementation(() => Promise.reject(new FetchError('Server Error', 500)))
    const resilient = useResilientFetch({
      fetcher,
      maxRetries: 0,
      failureThreshold: 2,
      cooldownDuration: 5000,
    })

    await expect(resilient('/api/test')).rejects.toThrow('Server Error')
    await expect(resilient('/api/test')).rejects.toThrow('Server Error')

    await expect(resilient('/api/test')).rejects.toThrow('Circuit breaker is OPEN')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('should close circuit after cooldown if request succeeds', async () => {
    const fetcher = vi
      .fn()
      .mockImplementationOnce(() => Promise.reject(new FetchError('Server Error', 500)))
      .mockImplementationOnce(() => Promise.reject(new FetchError('Server Error', 500)))
      .mockResolvedValueOnce({ data: 'recovered' })

    const resilient = useResilientFetch({
      fetcher,
      maxRetries: 0,
      failureThreshold: 2,
      cooldownDuration: 10,
    })

    await expect(resilient('/api/test')).rejects.toThrow('Server Error')
    await expect(resilient('/api/test')).rejects.toThrow('Server Error')

    await new Promise((resolve) => setTimeout(resolve, 20))

    const result = await resilient('/api/test')
    expect(result).toEqual({ data: 'recovered' })
    expect(fetcher).toHaveBeenCalledTimes(3)
  })
})
