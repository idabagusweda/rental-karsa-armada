import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useProofBlobUrl, openProofInNewTab } from '../../utils/proof'

vi.mock('../../api/client', () => ({
  default: { get: vi.fn() },
}))

import client from '../../api/client'

beforeEach(() => {
  vi.mocked(client.get).mockReset()
  global.URL.createObjectURL = vi.fn(() => 'blob:proof-1')
  global.URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useProofBlobUrl', () => {
  it('tidak mengambil data bila belum diaktifkan', () => {
    const { result } = renderHook(() => useProofBlobUrl(1, false))

    expect(client.get).not.toHaveBeenCalled()
    expect(result.current).toEqual({ url: null, loading: false, error: false })
  })

  it('mengambil bukti sebagai blob dan membuat object URL', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: new Blob(['x']) })

    const { result } = renderHook(() => useProofBlobUrl(9, true))

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(client.get).toHaveBeenCalledWith('/api/payments/9/proof', { responseType: 'blob' })
    expect(result.current.url).toBe('blob:proof-1')
    expect(result.current.error).toBe(false)
  })

  it('menandai error saat permintaan gagal', async () => {
    vi.mocked(client.get).mockRejectedValue(new Error('403'))

    const { result } = renderHook(() => useProofBlobUrl(9, true))

    await waitFor(() => expect(result.current.error).toBe(true))
    expect(result.current.url).toBeNull()
  })

  it('mencabut object URL saat unmount', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: new Blob(['x']) })

    const { unmount } = renderHook(() => useProofBlobUrl(9, true))
    await waitFor(() => expect(global.URL.createObjectURL).toHaveBeenCalled())

    unmount()
    expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:proof-1')
  })
})

describe('openProofInNewTab', () => {
  it('membuka tab baru dan mengisi href dengan blob', async () => {
    const win = { location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(win)
    vi.mocked(client.get).mockResolvedValue({ data: new Blob(['x']) })

    await openProofInNewTab(3)

    expect(win.location.href).toBe('blob:proof-1')
  })

  it('menutup tab dan melempar ulang bila fetch gagal', async () => {
    const win = { location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(win)
    vi.mocked(client.get).mockRejectedValue(new Error('failure'))

    await expect(openProofInNewTab(3)).rejects.toThrow('failure')
    expect(win.close).toHaveBeenCalled()
  })

  it('memakai tautan unduhan bila popup diblokir', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)
    vi.mocked(client.get).mockResolvedValue({ data: new Blob(['x']) })
    const click = vi.fn()
    const createElement = vi.spyOn(document, 'createElement').mockReturnValue({ click, href: '', target: '', rel: '' })

    await openProofInNewTab(3)

    expect(click).toHaveBeenCalled()
    createElement.mockRestore()
  })
})
