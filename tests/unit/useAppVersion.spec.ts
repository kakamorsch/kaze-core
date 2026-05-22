import { describe, it, expect } from 'vitest'
import { useAppVersion } from '@/composables/useAppVersion'

describe('useAppVersion', () => {
  it('should return a string', () => {
    const result = useAppVersion()
    expect(typeof result).toBe('string')
  })

  it('should return a non-empty string', () => {
    const result = useAppVersion()
    expect(result.length).toBeGreaterThan(0)
  })
})
