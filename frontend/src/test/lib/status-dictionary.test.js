import { describe, it, expect } from 'vitest'
import {
  STATUS_DICTIONARY,
  getStatusEntry,
  getStatusLabel,
} from '../../lib/status-dictionary'

describe('status dictionary', () => {
  it('menyediakan label admin dan pelanggan untuk setiap status kendaraan', () => {
    expect(STATUS_DICTIONARY.vehicle.available.label).toBe('Tersedia')
    expect(STATUS_DICTIONARY.vehicle.rented.customerLabel).toBe('Sedang disewa')
    expect(STATUS_DICTIONARY.vehicle.maintenance.customerLabel).toBe('Dalam perawatan')
  })

  it('setiap entri punya label, tone, adminLabel, dan customerLabel', () => {
    for (const [kind, statuses] of Object.entries(STATUS_DICTIONARY)) {
      for (const [status, entry] of Object.entries(statuses)) {
        expect(entry.label, `${kind}.${status}.label`).toBeTruthy()
        expect(entry.tone, `${kind}.${status}.tone`).toBeTruthy()
        expect(entry.adminLabel, `${kind}.${status}.adminLabel`).toBe(entry.label)
        expect(entry.customerLabel, `${kind}.${status}.customerLabel`).toBeTruthy()
        expect(entry.adminTone, `${kind}.${status}.adminTone`).toBe(entry.tone)
      }
    }
  })

  it('status rental approved memakai tone info', () => {
    expect(STATUS_DICTIONARY.rental.approved.tone).toBe('info')
  })

  it('getStatusEntry mengembalikan undefined untuk kombinasi tak dikenal', () => {
    expect(getStatusEntry('vehicle', 'unknown')).toBeUndefined()
    expect(getStatusEntry('unknown', 'available')).toBeUndefined()
  })

  it('getStatusLabel memakai label atau fallback ke nilai mentah', () => {
    expect(getStatusLabel('payment', 'verified')).toBe('Terverifikasi')
    expect(getStatusLabel('payment', 'mystery')).toBe('mystery')
    expect(getStatusLabel('payment', null)).toBe('-')
  })
})
