import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface User {
  id: string
  email: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)

  const isAuthenticated = computed<boolean>(() => user.value !== null)

  function login(newUser: User): void {
    user.value = newUser
  }

  function logout(): void {
    user.value = null
  }

  return {
    user,
    isAuthenticated,
    login,
    logout,
  }
})
