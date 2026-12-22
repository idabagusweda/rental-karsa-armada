import { describe, it, expect } from 'vitest'
import { shortCategoryName } from '../../utils/category'

describe('shortCategoryName', () => {
  it('mengambil isi tanda kurung bila ada', () => {
    expect(shortCategoryName('Multi-Purpose Vehicle (MPV)')).toBe('MPV')
    expect(shortCategoryName('Sport Utility Vehicle (SUV)')).toBe('SUV')
  })

  it('memakai alias bila tidak ada tanda kurung', () => {
    expect(shortCategoryName('Multi-Purpose Vehicle')).toBe('MPV')
    expect(shortCategoryName('Sport Utility Vehicle')).toBe('SUV')
    expect(shortCategoryName('Minibus')).toBe('Minibus')
    expect(shortCategoryName('Hybrid & Electric')).toBe('Hybrid & EV')
  })

  it('menerima object vehicle dengan relasi category', () => {
    expect(shortCategoryName({ category: { name: 'Luxury Car' } })).toBe('Luxury Car')
    expect(shortCategoryName({ category_name: 'Sedan' })).toBe('Sedan')
    expect(shortCategoryName({ name: 'Minibus' })).toBe('Minibus')
  })

  it('mengembalikan nama apa adanya bila tidak cocok alias', () => {
    expect(shortCategoryName('City Car')).toBe('City Car')
  })

  it('fallback ke Kendaraan bila kosong', () => {
    expect(shortCategoryName('')).toBe('Kendaraan')
    expect(shortCategoryName({})).toBe('Kendaraan')
    expect(shortCategoryName(null)).toBe('Kendaraan')
  })
})
