import { describe, it, expect } from 'vitest'
import {
  handleApiError,
  translateMessage,
  parseAuthError,
  parseCheckoutErrors,
} from '../../utils/apiError'

const axiosError = (status, data) => ({ response: { status, data } })

describe('handleApiError', () => {
  it('pesan khusus tanpa respons (server mati)', () => {
    expect(handleApiError(new Error('Network'))).toContain('Gagal terhubung ke server')
  })

  it('404', () => {
    expect(handleApiError(axiosError(404, {}))).toContain('404')
  })

  it('422 memakai pesan validasi pertama', () => {
    expect(
      handleApiError(axiosError(422, { errors: { email: ['Email sudah dipakai.'] } })),
    ).toBe('Email sudah dipakai.')
  })

  it('422 tanpa errors memakai field message', () => {
    expect(handleApiError(axiosError(422, { message: 'Isian tidak valid.' }))).toBe(
      'Isian tidak valid.',
    )
  })

  it('401 menyebut sesi berakhir', () => {
    expect(handleApiError(axiosError(401, {}))).toContain('Sesi Anda telah berakhir')
  })

  it('403 menyebut akses ditolak', () => {
    expect(handleApiError(axiosError(403, {}))).toContain('tidak memiliki akses')
  })

  it('5xx menyebut kesalahan server', () => {
    expect(handleApiError(axiosError(503, {}))).toContain('kesalahan pada server')
  })

  it('status lain jatuh ke pesan data.message', () => {
    expect(handleApiError(axiosError(409, { message: 'Konflik.' }))).toBe('Konflik.')
    expect(handleApiError(axiosError(409, {}))).toContain('tidak diketahui')
  })
})

describe('translateMessage', () => {
  it('menerjemahkan pesan validasi umum Laravel', () => {
    expect(translateMessage('The password confirmation does not match.')).toBe(
      'Konfirmasi kata sandi tidak cocok.',
    )
    expect(translateMessage('The email has already been taken.', 'email')).toBe(
      'Email sudah terdaftar.',
    )
    expect(translateMessage('The password must be at least 8 characters.')).toBe(
      'Kata sandi minimal 8 karakter.',
    )
    expect(translateMessage('The name field is required.')).toBe('Kolom ini wajib diisi.')
    expect(translateMessage('The email must be a valid email address.')).toBe(
      'Format email tidak valid.',
    )
  })

  it('menerjemahkan kredensial salah menjadi pesan generik', () => {
    expect(translateMessage('Invalid credentials')).toBe('Email atau kata sandi salah.')
  })

  it('mengembalikan pesan asli bila tidak dikenal', () => {
    expect(translateMessage('Pesan kustom.')).toBe('Pesan kustom.')
  })
})

describe('parseAuthError', () => {
  it('memisahkan field dari galat global', () => {
    const result = parseAuthError(
      axiosError(422, {
        errors: { email: ['The email has already been taken.'], name: ['The name field is required.'] },
      }),
    )

    expect(result.fields.email).toBe('Email sudah terdaftar.')
    expect(result.fields.name).toBe('Kolom ini wajib diisi.')
    expect(result.global).toBe('')
  })

  it('memetakan konfirmasi password ke field password_confirmation', () => {
    const result = parseAuthError(
      axiosError(422, { errors: { password: ['The password confirmation does not match.'] } }),
    )

    expect(result.fields.password_confirmation).toBe('Konfirmasi kata sandi tidak cocok.')
  })

  it('kredensial salah menjadi galat global, bukan field', () => {
    const result = parseAuthError(axiosError(422, { errors: { email: ['Invalid credentials'] } }))

    expect(result.global).toBe('Email atau kata sandi salah.')
  })

  it('401 menjadi galat global', () => {
    expect(parseAuthError(axiosError(401, {})).global).toBe('Email atau kata sandi salah.')
  })

  it('error jaringan memakai pesan handleApiError', () => {
    expect(parseAuthError(new Error('Network')).global).toContain('Gagal terhubung')
  })
})

describe('parseCheckoutErrors', () => {
  const cart = [
    { name: 'Avanza' },
    { name: 'Fortuner' },
  ]

  it('memetakan items.N.field ke item pada index yang tepat', () => {
    const result = parseCheckoutErrors(
      axiosError(422, {
        errors: {
          'items.0.start_date': ['Tanggal mulai wajib diisi.'],
          'items.1.vehicle_id': ['Kendaraan sudah dipesan.'],
        },
      }),
      cart,
    )

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ itemIndex: 0, itemName: 'Avanza', error: 'Tanggal mulai wajib diisi.' })
    expect(result[1]).toMatchObject({ itemIndex: 1, itemName: 'Fortuner' })
  })

  it('error flat items menjadi baris Umum', () => {
    const result = parseCheckoutErrors(
      axiosError(422, { errors: { items: ['Kendaraan sedang maintenance.'] } }),
      cart,
    )

    expect(result[0]).toMatchObject({ itemIndex: null, itemName: 'Umum' })
  })

  it('memakai fallback nama ketika index di luar cart', () => {
    const result = parseCheckoutErrors(
      axiosError(422, { errors: { 'items.7.end_date': ['Tanggal tidak valid.'] } }),
      cart,
    )

    expect(result[0].itemName).toBe('Kendaraan #8')
  })

  it('mengembalikan array kosong untuk status selain 422', () => {
    expect(parseCheckoutErrors(axiosError(500, { errors: {} }), cart)).toEqual([])
  })
})
