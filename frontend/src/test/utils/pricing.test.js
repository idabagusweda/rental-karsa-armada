import { describe, it, expect } from 'vitest'
import {
  getItemDays,
  buildCartLine,
  buildServerLine,
  summarizeLines,
  hitungTotal,
} from '../../utils/pricing'

describe('getItemDays', () => {
  it('menghitung hari antar tanggal', () => {
    expect(getItemDays({ start_date: '2026-10-05', end_date: '2026-10-08' })).toBe(3)
  })

  it('hari yang sama dihitung 1 hari (aturan backend)', () => {
    expect(getItemDays({ start_date: '2026-10-05', end_date: '2026-10-05' })).toBe(1)
  })

  it('mengembalikan 0 bila tanggal belum lengkap', () => {
    expect(getItemDays({ start_date: '2026-10-05' })).toBe(0)
    expect(getItemDays()).toBe(0)
  })
})

describe('buildCartLine', () => {
  it('memakai harga katalog add-on untuk baris baru', () => {
    const line = buildCartLine(
      {
        vehicle_id: 1,
        name: 'Avanza',
        daily_rate: 350000,
        start_date: '2026-10-05',
        end_date: '2026-10-08',
        addons: [{ addon_id: 1, addon_name: 'Jasa Driver', quantity: 2 }],
      },
      [{ id: 1, name: 'Jasa Driver', price: 150000, price_type: 'per_day' }],
    )

    expect(line.days).toBe(3)
    expect(line.dailyRate).toBe(350000)
    expect(line.rentalSubtotal).toBe(1050000)
    // 150.000 x 2 unit x 3 hari
    expect(line.addonsCost).toBe(900000)
    expect(line.subtotal).toBe(1950000)
  })

  it('membuang harga add-on lama dari subtotal tersimpan', () => {
    const line = buildCartLine(
      {
        daily_rate: 100000,
        subtotal: 500000, // 300.000 sewa + 200.000 add-on lama
        start_date: '2026-10-05',
        end_date: '2026-10-08',
        addons: [{ addon_name: 'Child Seat', price: 200000 }],
      },
      [{ id: 9, name: 'Child Seat', price: 30000, price_type: 'per_day' }],
    )

    expect(line.rentalSubtotal).toBe(300000)
    expect(line.addonsCost).toBe(90000)
  })

  it('menurunkan tarif harian dari subtotal bila daily_rate kosong', () => {
    const line = buildCartLine({
      subtotal: 600000,
      start_date: '2026-10-05',
      end_date: '2026-10-08',
      addons: [],
    })

    expect(line.dailyRate).toBe(200000)
  })
})

describe('buildServerLine', () => {
  it('memisahkan biaya add-on dari subtotal server', () => {
    const line = buildServerLine({
      name: 'Fortuner',
      total_days: 2,
      subtotal: 1000000,
      addons: [{ addon_name: 'Asuransi', quantity: 1, price: 100000 }],
    })

    expect(line.rentalSubtotal).toBe(900000)
    expect(line.dailyRate).toBe(450000)
    expect(line.addonsCost).toBe(100000)
  })

  it('memakai nama kendaraan dari relasi bila name kosong', () => {
    const line = buildServerLine({ vehicle: { name: 'Xpander', daily_rate: 400000 }, total_days: 1, subtotal: 400000 })
    expect(line.name).toBe('Xpander')
    expect(line.dailyRate).toBe(400000)
  })
})

describe('summarizeLines', () => {
  it('mengutamakan grand total dari server', () => {
    const summary = summarizeLines(
      [{ rentalSubtotal: 700000, addonsCost: 0 }],
      900000,
    )

    expect(summary.computedTotal).toBe(700000)
    expect(summary.grandTotal).toBe(900000)
    // DP 30% dibulatkan ke atas
    expect(summary.dp).toBe(270000)
    expect(summary.remaining).toBe(630000)
  })

  it('menghitung grand total sendiri bila server tidak mengirim nilai valid', () => {
    const summary = summarizeLines([
      { rentalSubtotal: 100000, addonsCost: 50000 },
      { rentalSubtotal: 200000, addonsCost: 0 },
    ])

    expect(summary.grandTotal).toBe(350000)
    expect(summary.dp).toBe(105000)
  })

  it('tidak pernah menghasilkan sisa negatif', () => {
    expect(summarizeLines([{ rentalSubtotal: 100, addonsCost: 0 }], 100).remaining).toBe(70)
  })
})

describe('hitungTotal', () => {
  it('mengembalikan nilai nol bila tanggal belum dipilih', () => {
    expect(hitungTotal({ dailyRate: 100000 })).toEqual({
      totalDays: 0,
      subtotal: 0,
      addonsCost: 0,
      grandTotal: 0,
      dp: 0,
      addonsDetail: [],
    })
  })

  it('menghitung add-on per hari dan sekali sewa', () => {
    const result = hitungTotal({
      dailyRate: 100000,
      start: '2026-10-05',
      end: '2026-10-08',
      selectedAddonQuantities: { 1: 1, 2: 2 },
      addonsList: [
        { id: 1, name: 'Driver', price: 150000, price_type: 'per_day' },
        { id: 2, name: 'Child Seat', price: 30000, price_type: 'once' },
      ],
    })

    expect(result.totalDays).toBe(3)
    expect(result.subtotal).toBe(300000)
    // 150.000 x 3 hari + 30.000 x 2 unit sekali sewa
    expect(result.addonsCost).toBe(510000)
    expect(result.grandTotal).toBe(810000)
    expect(result.dp).toBe(243000)
    expect(result.addonsDetail).toHaveLength(2)
  })

  it('mengabaikan add-on dengan jumlah 0 atau tidak ada di katalog', () => {
    const result = hitungTotal({
      dailyRate: 100000,
      start: '2026-10-05',
      end: '2026-10-06',
      selectedAddonQuantities: { 1: 0, 99: 2 },
      addonsList: [{ id: 1, name: 'Driver', price: 150000, price_type: 'per_day' }],
    })

    expect(result.addonsCost).toBe(0)
    expect(result.addonsDetail).toEqual([])
  })
})
