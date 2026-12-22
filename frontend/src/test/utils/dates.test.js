import { describe, it, expect } from 'vitest'
import {
  parseISODate,
  toISODate,
  addDays,
  diffInDays,
  rangesOverlap,
  formatTanggalRange,
  getRentalPeriod,
} from '../../utils/dates'

describe('parseISODate', () => {
  it('mengurai tanggal ISO tanpa waktu sebagai tanggal lokal', () => {
    const d = parseISODate('2026-10-05')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(9) // Oktober = index 9
    expect(d.getDate()).toBe(5)
  })

  it('menerima timestamp ISO dengan jam', () => {
    expect(parseISODate('2026-10-05T10:30:00Z')).toBeInstanceOf(Date)
  })

  it('mengembalikan null untuk input kosong atau tidak valid', () => {
    expect(parseISODate('')).toBeNull()
    expect(parseISODate(null)).toBeNull()
    expect(parseISODate('bukan-tanggal')).toBeNull()
  })
})

describe('toISODate', () => {
  it('memformat tanggal dengan padding dua digit', () => {
    expect(toISODate(new Date(2026, 0, 3))).toBe('2026-01-03')
  })

  it('mengembalikan null untuk Date tidak valid', () => {
    expect(toISODate(new Date('x'))).toBeNull()
    expect(toISODate(null)).toBeNull()
  })
})

describe('addDays', () => {
  it('menambah hari melewati batas bulan', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02')
  })

  it('mengurangi hari melewati batas tahun', () => {
    expect(addDays('2026-01-02', -3)).toBe('2025-12-30')
  })

  it('menghormati tahun kabisat', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('mengembalikan null untuk tanggal tidak valid', () => {
    expect(addDays('bukan-tanggal', 1)).toBeNull()
  })
})

describe('diffInDays', () => {
  it('menghitung selisih hari lintas bulan', () => {
    expect(diffInDays('2026-11-03', '2026-10-30')).toBe(4)
  })

  it('mengembalikan 0 untuk tanggal yang sama', () => {
    expect(diffInDays('2026-10-05', '2026-10-05')).toBe(0)
  })

  it('negatif bila tanggal selesai mendahului tanggal mulai', () => {
    expect(diffInDays('2026-10-01', '2026-10-05')).toBe(-4)
  })

  it('menghitung lintas tahun kabisat dengan benar', () => {
    expect(diffInDays('2028-03-01', '2028-02-28')).toBe(2)
  })

  it('mengembalikan 0 untuk input tidak valid', () => {
    expect(diffInDays('', '2026-10-05')).toBe(0)
  })
})

describe('rangesOverlap', () => {
  it('mendeteksi irisan rentang', () => {
    expect(rangesOverlap('2026-10-01', '2026-10-05', '2026-10-04', '2026-10-08')).toBe(true)
  })

  it('mendeteksi ujung yang bersentuhan sebagai overlap', () => {
    expect(rangesOverlap('2026-10-01', '2026-10-05', '2026-10-05', '2026-10-08')).toBe(true)
  })

  it('menganggap rentang bersebelahan tanpa hari sama sebagai tidak overlap', () => {
    expect(rangesOverlap('2026-10-01', '2026-10-04', '2026-10-05', '2026-10-08')).toBe(false)
  })

  it('mengembalikan false bila salah satu batas kosong', () => {
    expect(rangesOverlap(null, '2026-10-05', '2026-10-01', '2026-10-02')).toBe(false)
  })
})

describe('formatTanggalRange', () => {
  it('menampilkan satu tanggal bila rentangnya sama', () => {
    const out = formatTanggalRange('2026-10-05', '2026-10-05')
    expect(out).toContain('2026')
    expect(out).not.toContain('s/d')
  })

  it('menampilkan kedua ujung rentang', () => {
    expect(formatTanggalRange('2026-10-05', '2026-10-08')).toContain('s/d')
  })

  it('mengembalikan tanda hubung bila keduanya kosong', () => {
    expect(formatTanggalRange(null, null)).toBe('-')
  })
})

describe('getRentalPeriod', () => {
  it('mengambil tanggal terawal dan terakhir dari items', () => {
    const period = getRentalPeriod({
      items: [
        { start_date: '2026-10-05', end_date: '2026-10-08' },
        { start_date: '2026-10-03', end_date: '2026-10-06' },
      ],
    })
    expect(period).toEqual({ start: '2026-10-03', end: '2026-10-08' })
  })

  it('mengembalikan null untuk rental tanpa items', () => {
    expect(getRentalPeriod({})).toEqual({ start: null, end: null })
    expect(getRentalPeriod(null)).toEqual({ start: null, end: null })
  })
})
