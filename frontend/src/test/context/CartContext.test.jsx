import { describe, it, expect, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { CartProvider, useCart } from '../../context/CartContext'

function setup() {
  return renderHook(() => useCart(), { wrapper: CartProvider })
}

const vehicle = (id, extra = {}) => ({
  vehicle_id: id,
  name: `Vehicle ${id}`,
  daily_rate: 100000,
  start_date: '2026-10-05',
  end_date: '2026-10-07',
  addons: [],
  ...extra,
})

beforeEach(() => {
  localStorage.clear()
})

describe('CartContext', () => {
  it('menambah item dan memberi cart_item_id unik', () => {
    const { result } = setup()

    act(() => result.current.addItem(vehicle(1)))
    act(() => result.current.addItem(vehicle(1)))

    expect(result.current.items).toHaveLength(2)
    expect(result.current.items[0].cart_item_id).toBeTruthy()
    expect(result.current.items[0].cart_item_id).not.toBe(result.current.items[1].cart_item_id)
    expect(result.current.count).toBe(2)
  })

  it('menolak item dengan tanggal selesai sebelum tanggal mulai', () => {
    const { result } = setup()

    expect(() =>
      act(() => result.current.addItem(vehicle(1, { start_date: '2026-10-07', end_date: '2026-10-05' }))),
    ).toThrow(/tidak boleh sebelum/)
    expect(result.current.items).toHaveLength(0)
  })

  it('update dan hapus item berdasarkan cart_item_id', () => {
    const { result } = setup()
    act(() => result.current.addItem(vehicle(1)))
    const id = result.current.items[0].cart_item_id

    act(() => result.current.updateItem(id, { notes: 'antar pagi' }))
    expect(result.current.items[0].notes).toBe('antar pagi')

    act(() => result.current.removeItem(id))
    expect(result.current.items).toHaveLength(0)
  })

  it('removeItem menerima string id maupun objek item', () => {
    const { result } = setup()
    act(() => result.current.addItem(vehicle(1)))
    act(() => result.current.addItem(vehicle(2)))

    act(() => result.current.removeItem(result.current.items[0]))
    expect(result.current.items).toHaveLength(1)

    act(() => result.current.removeItem(result.current.items[0].cart_item_id))
    expect(result.current.items).toHaveLength(0)
  })

  it('clearCart mengosongkan keranjang', () => {
    const { result } = setup()
    act(() => result.current.addItem(vehicle(1)))
    act(() => result.current.clearCart())

    expect(result.current.items).toHaveLength(0)
    expect(result.current.count).toBe(0)
  })

  it('hasOverlap mendeteksi kendaraan yang sama dengan rentang bertumpuk', () => {
    const { result } = setup()
    act(() => result.current.addItem(vehicle(1)))

    expect(result.current.hasOverlap(1, '2026-10-06', '2026-10-09')).toBe(true)
    expect(result.current.hasOverlap(1, '2026-10-10', '2026-10-12')).toBe(false)
    // kendaraan berbeda tidak dianggap overlap
    expect(result.current.hasOverlap(2, '2026-10-06', '2026-10-09')).toBe(false)
  })

  it('memulihkan keranjang dari localStorage dan menormalkan item lama', () => {
    localStorage.setItem(
      'rental_karsa_cart',
      JSON.stringify({
        items: [
          { vehicle_id: 3, name: 'Lama', addons: [{ addon_name: 'Driver' }] },
        ],
      }),
    )

    const { result } = setup()

    expect(result.current.items).toHaveLength(1)
    expect(result.current.items[0].cart_item_id).toBeTruthy()
    expect(result.current.items[0].addons[0].quantity).toBe(1)
  })

  it('mengabaikan localStorage yang rusak', () => {
    localStorage.setItem('rental_karsa_cart', '{not json')
    const { result } = setup()

    expect(result.current.items).toEqual([])
  })

  it('menyimpan keranjang ke localStorage setiap ada perubahan', () => {
    const { result } = setup()
    act(() => result.current.addItem(vehicle(1)))

    const stored = JSON.parse(localStorage.getItem('rental_karsa_cart'))
    expect(stored.items).toHaveLength(1)
    expect(stored.items[0].vehicle_id).toBe(1)
  })

  it('useCart tanpa provider melempar error yang jelas', () => {
    expect(() => renderHook(() => useCart())).toThrow(/must be used within a CartProvider/)
  })
})
