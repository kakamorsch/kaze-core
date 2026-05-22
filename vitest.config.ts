import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'url'
import { resolve, dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './'),
      '~': resolve(__dirname, './'),
    },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      thresholds: {
        lines: 85,
        functions: 85,
        branches: 85,
        statements: 85,
      },
      exclude: [
        'node_modules/',
        '.nuxt/',
        '**/*.config.*',
        '.eslintrc.cjs',
        'commitlint.config.cjs',
        'playwright.config.ts',
        'vitest.config.ts',
        'tsconfig.eslint.json',
        '**/*.d.ts',
        'coverage/',
        'tests/e2e/**',
        'app.vue',
        'pages/**/*.vue',
      ],
    },
  },
})
