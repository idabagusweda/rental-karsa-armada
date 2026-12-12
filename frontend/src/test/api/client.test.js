import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

/**
 * `src/api/client.js` memasang interceptor saat modul di-import, jadi modul
 * harus di-reset tiap test agar localStorage dan window.location bersih.
 */
async function loadClient() {
  vi.resetModules()
  const mod = await import('../../api/client')
  return mod.default
}

const axiosError = (status) => ({ response: { status, data: {} } })

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('request interceptor', () => {
  it('menyisipkan Authorization bila token ada', async () => {
    localStorage.setItem('token', 'abc123')
    const client = await loadClient()

    const handler = client.interceptors.request.handlers[0].fulfilled
    const config = handler({ headers: {} })

    expect(config.headers.Authorization).toBe('Bearer abc123')
  })

  it('tidak menyisipkan Authorization bila token tidak ada', async () => {
    const client = await loadClient()

    const config = client.interceptors.request.handlers[0].fulfilled({ headers: {} })
    expect(config.headers.Authorization).toBeUndefined()
  })
})

describe('response interceptor 401', () => {
  it('menghapus token dan memancarkan event auth:expired', async () => {
    localStorage.setItem('token', 'abc123')
    window.history.replaceState({}, '', '/vehicles')
    const listener = vi.fn()
    window.addEventListener('auth:expired', listener)

    const client = await loadClient()
    const rejected = client.interceptors.response.handlers[0].rejected

    await expect(rejected(axiosError(401))).rejects.toBeTruthy()

    expect(localStorage.getItem('token')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    window.removeEventListener('auth:expired', listener)
  })

  it('tidak mengalihkan halaman dari route publik', async () => {
    window.history.replaceState({}, '', '/login')
    const client = await loadClient()
    const rejected = client.interceptors.response.handlers[0].rejected

    await rejected(axiosError(401)).catch(() => {})

    expect(window.location.pathname).toBe('/login')
  })

  it('meneruskan error non-401 tanpa efek samping', async () => {
    localStorage.setItem('token', 'abc123')
    const client = await loadClient()
    const rejected = client.interceptors.response.handlers[0].rejected

    await expect(rejected(axiosError(422))).rejects.toBeTruthy()
    expect(localStorage.getItem('token')).toBe('abc123')
  })
})
