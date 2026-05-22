import { $fetch } from 'ofetch'

type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface FetcherError extends Error {
  statusCode?: number
}

export interface Fetcher {
  (url: string, options?: RequestInit): Promise<unknown>
}

export interface ResilientFetchOptions {
  fetcher?: Fetcher
  maxRetries?: number
  retryDelay?: number
  failureThreshold?: number
  cooldownDuration?: number
}

class CircuitBreaker {
  private state: CircuitState = 'CLOSED'
  private failures = 0
  private lastFailureTime = 0

  constructor(
    private readonly failureThreshold: number,
    private readonly cooldownDuration: number,
  ) {}

  canExecute(): boolean {
    if (this.state === 'CLOSED') return true
    if (this.state === 'HALF_OPEN') return true

    const now = Date.now()
    if (now - this.lastFailureTime >= this.cooldownDuration) {
      this.state = 'HALF_OPEN'
      return true
    }

    return false
  }

  recordSuccess(): void {
    this.failures = 0
    this.state = 'CLOSED'
  }

  recordFailure(): void {
    this.failures += 1
    this.lastFailureTime = Date.now()

    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN'
    }
  }

  getState(): CircuitState {
    return this.state
  }
}

function isServerError(error: unknown): boolean {
  if (error instanceof Error && 'statusCode' in error) {
    const statusCode = (error as FetcherError).statusCode
    return typeof statusCode === 'number' && statusCode >= 500 && statusCode < 600
  }
  return false
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function useResilientFetch(options: ResilientFetchOptions = {}) {
  const {
    fetcher,
    maxRetries = 3,
    retryDelay = 1000,
    failureThreshold = 5,
    cooldownDuration = 30000,
  } = options

  const fetchFn: Fetcher =
    fetcher ?? ((url: string, opts?: RequestInit): Promise<unknown> => $fetch(url, opts))

  const circuit = new CircuitBreaker(failureThreshold, cooldownDuration)

  return async function resilientFetch<T>(url: string, fetchOptions?: RequestInit): Promise<T> {
    if (!circuit.canExecute()) {
      throw new Error('Circuit breaker is OPEN')
    }

    let lastError: Error | undefined

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await (fetchFn(url, fetchOptions) as Promise<T>)
        circuit.recordSuccess()
        return result
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))

        if (!isServerError(error)) {
          circuit.recordFailure()
          throw lastError
        }

        if (attempt < maxRetries) {
          await sleep(retryDelay)
        }
      }
    }

    circuit.recordFailure()
    throw lastError
  }
}
