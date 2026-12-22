import { describe, it, expect } from 'vitest'
import { formatRupiah } from '../../utils/format'

describe('formatRupiah', () => {
  it('memformat angka menjadi rupiah tanpa desimal', () => {
    const out = formatRupiah(350000)
    expect(out).toContain('350')
    expect(out).not.toContain(',00')
  })

  it('memformat nol', () => {
    expect(formatRupiah(0)).toContain('0')
  })

  it('memakai pemisah ribuan', () => {
    expect(formatRupiah(1250000)).toMatch(/1[.\s]?250[.\s]?000/)
  })
})
