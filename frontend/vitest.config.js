import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Unit & interaction tests. jsdom dipakai karena komponen mengakses
// localStorage, IntersectionObserver, dan window.location.
export default defineConfig({
  plugins: [react()],
  define: {
    // `src/api/client.js` melempar error bila VITE_API_URL kosong.
    // Di test, modul hanya perlu bisa di-import, bukan memanggil server.
    'import.meta.env.VITE_API_URL': JSON.stringify('http://localhost:8000'),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: false,
    include: ['src/**/*.test.{js,jsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/utils/**', 'src/lib/**', 'src/context/**', 'src/api/**'],
      exclude: ['src/test/**'],
      thresholds: {
        statements: 60,
        branches: 60,
        functions: 50,
        lines: 60,
      },
    },
  },
})
