import { describe, it, expect } from 'vitest'
import {
  calculateAddonLineTotal,
  resolveCartAddons,
  getCartAddonQuantity,
} from '../../utils/cartAddons'

describe('calculateAddonLineTotal', () => {
  it('add-on per hari dikali jumlah hari', () => {
    expect(
      calculateAddonLineTotal({ unit_price: 150000, price_type: 'per_day' }, 2, 3),
    ).toBe(900000)
  })

  it('add-on sekali sewa tidak dikali hari', () => {
    expect(
      calculateAddonLineTotal({ unit_price: 30000, price_type: 'once' }, 2, 3),
    ).toBe(60000)
  })

  it('jumlah negatif atau bukan angka dianggap 0', () => {
    expect(calculateAddonLineTotal({ unit_price: 10000, price_type: 'once' }, -3, 1)).toBe(0)
    expect(calculateAddonLineTotal({ unit_price: 10000, price_type: 'once' }, 'x', 1)).toBe(0)
  })

  it('totalDays nol tetap dihitung 1 hari', () => {
    expect(calculateAddonLineTotal({ unit_price: 10000, price_type: 'per_day' }, 1, 0)).toBe(10000)
  })
})

describe('resolveCartAddons', () => {
  const catalog = [
    { id: 1, name: 'Jasa Driver', price: 150000, price_type: 'per_day' },
    { id: 2, name: 'Asuransi Perjalanan', price: 50000, price_type: 'per_day' },
  ]

  it('menandai add-on yang tidak ada di katalog sebagai unavailable', () => {
    const resolved = resolveCartAddons([{ addon_name: 'Layanan Hilang', price: 1000 }], catalog, 2)

    expect(resolved[0].unavailable).toBe(true)
    expect(resolved[0].addon_id).toBeNull()
    expect(resolved[0].price).toBe(1000)
  })

  it('mencocokkan berdasarkan addon_id', () => {
    const resolved = resolveCartAddons([{ addon_id: 1, quantity: 2 }], catalog, 3)

    expect(resolved[0].unavailable).toBe(false)
    expect(resolved[0].addon_name).toBe('Jasa Driver')
    expect(resolved[0].price).toBe(900000) // 150.000 x 2 x 3
  })

  it('mencocokkan berdasarkan nama tanpa memedulikan kapital', () => {
    const resolved = resolveCartAddons([{ addon_name: '  jasa driver ' }], catalog, 1)

    expect(resolved[0].addon_id).toBe(1)
    expect(resolved[0].unavailable).toBe(false)
  })

  it('katalog null memakai harga tersimpan tanpa menandai unavailable', () => {
    const resolved = resolveCartAddons([{ addon_name: 'Driver', price: 150000, quantity: 1 }], null, 1)

    expect(resolved[0].unavailable).toBe(false)
    expect(resolved[0].price).toBe(150000)
  })

  it('quantity minimal 1', () => {
    const resolved = resolveCartAddons([{ addon_id: 1, quantity: 0 }], catalog, 1)

    expect(resolved[0].quantity).toBe(1)
  })

  it('input bukan array mengembalikan array kosong', () => {
    expect(resolveCartAddons(null, catalog, 1)).toEqual([])
  })
})

describe('getCartAddonQuantity', () => {
  it('mengambil jumlah add-on yang cocok', () => {
    expect(
      getCartAddonQuantity([{ addon_id: 1, quantity: 3 }, { addon_id: 2, quantity: 1 }], '1'),
    ).toBe(3)
  })

  it('mengembalikan 0 bila tidak ada yang cocok', () => {
    expect(getCartAddonQuantity([{ addon_id: 1, quantity: 3 }], 9)).toBe(0)
    expect(getCartAddonQuantity([], 1)).toBe(0)
  })
})
