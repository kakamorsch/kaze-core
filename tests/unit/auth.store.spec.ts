import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('should not be authenticated by default', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })

  it('should have null user by default', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
  })

  it('should authenticate after login', () => {
    const store = useAuthStore()
    store.login({ id: '1', email: 'test@example.com' })
    expect(store.isAuthenticated).toBe(true)
    expect(store.user).toEqual({ id: '1', email: 'test@example.com' })
  })

  it('should clear session after logout', () => {
    const store = useAuthStore()
    store.login({ id: '1', email: 'test@example.com' })
    store.logout()
    expect(store.isAuthenticated).toBe(false)
    expect(store.user).toBeNull()
  })
})
