import { describe, it, expect, vi, beforeEach } from 'vitest'
import { revalidateCartItem, revalidateCart } from '../../utils/cartValidator'

vi.mock('../../api/client', () => ({
  default: { get: vi.fn() },
}))

import client from '../../api/client'

const vehicle = (over = {}) => ({
  id: 1,
  name: 'Avanza',
  status: 'available',
  daily_rate: 350000,
  ...over,
})

beforeEach(() => {
  vi.mocked(client.get).mockReset()
})

describe('revalidateCartItem', () => {
  it('mengembalikan valid bila kendaraan tersedia dan harga sama', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: { data: vehicle() } })

    const result = await revalidateCartItem({
      vehicle_id: 1,
      daily_rate: 350000,
      start_date: '2026-10-05',
      end_date: '2026-10-07',
    })

    expect(result.valid).toBe(true)
    expect(result.fresh.name).toBe('Avanza')
  })

  it('menandai kendaraan dalam maintenance sebagai unavailable', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: { data: vehicle({ status: 'maintenance' }) } })

    const result = await revalidateCartItem({ vehicle_id: 1, daily_rate: 350000 })

    expect(result.valid).toBe(false)
    expect(result.errorType).toBe('unavailable')
    expect(result.error).toContain('perawatan')
  })

  it('menandai perubahan harga', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: { data: vehicle({ daily_rate: 400000 }) } })

    const result = await revalidateCartItem({ vehicle_id: 1, daily_rate: 350000 })

    expect(result.valid).toBe(false)
    expect(result.errorType).toBe('price_changed')
    expect(result.error).toContain('berubah')
  })

  it('menandai kendaraan yang sudah dihapus', async () => {
    vi.mocked(client.get).mockRejectedValue({ response: { status: 404 } })

    const result = await revalidateCartItem({ vehicle_id: 1, name: 'Avanza', daily_rate: 350000 })

    expect(result.valid).toBe(false)
    expect(result.errorType).toBe('not_found')
    expect(result.error).toContain('tidak ditemukan')
  })

  it('menandai galat jaringan', async () => {
    vi.mocked(client.get).mockRejectedValue(new Error('timeout'))

    const result = await revalidateCartItem({ vehicle_id: 1, daily_rate: 350000 })

    expect(result.valid).toBe(false)
    expect(result.errorType).toBe('network')
  })
})

describe('revalidateCart', () => {
  it('valid bila semua item valid', async () => {
    vi.mocked(client.get).mockResolvedValue({ data: { data: vehicle() } })

    const result = await revalidateCart([
      { vehicle_id: 1, daily_rate: 350000 },
      { vehicle_id: 2, daily_rate: 350000 },
    ])

    expect(result.valid).toBe(true)
    expect(result.invalidItems).toHaveLength(0)
    expect(result.freshData.size).toBe(2)
  })

  it('mengumpulkan item yang tidak valid beserta alasannya', async () => {
    vi.mocked(client.get)
      .mockResolvedValueOnce({ data: { data: vehicle() } })
      .mockRejectedValueOnce({ response: { status: 404 } })

    const result = await revalidateCart([
      { vehicle_id: 1, daily_rate: 350000 },
      { vehicle_id: 2, name: 'Fortuner', daily_rate: 800000 },
    ])

    expect(result.valid).toBe(false)
    expect(result.invalidItems).toHaveLength(1)
    expect(result.invalidItems[0].errorType).toBe('not_found')
    expect(result.freshData.has(1)).toBe(true)
  })
})
