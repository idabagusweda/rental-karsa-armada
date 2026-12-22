import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorBanner, SuccessBanner, EmptyState } from '../../components/ui/feedback'

describe('ErrorBanner', () => {
  it('menampilkan pesan dan tombol coba lagi', () => {
    render(<ErrorBanner message="Gagal memuat data." onRetry={() => {}} />)

    expect(screen.getByText('Gagal memuat data.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeInTheDocument()
  })

  it('memanggil onRetry saat tombol diklik', async () => {
    const onRetry = vi.fn()
    render(<ErrorBanner message="Gagal." onRetry={onRetry} />)

    await userEvent.click(screen.getByRole('button', { name: 'Coba Lagi' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('tidak merender tombol tanpa onRetry', () => {
    render(<ErrorBanner message="Gagal." />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('mengembalikan null bila message kosong', () => {
    const { container } = render(<ErrorBanner message="" />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('SuccessBanner', () => {
  it('menampilkan pesan sukses dan tombol tutup', () => {
    render(<SuccessBanner message="Berhasil disimpan." onClose={() => {}} />)

    expect(screen.getByText('Berhasil disimpan.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tutup notifikasi' })).toBeInTheDocument()
  })

  it('memanggil onClose saat tombol tutup diklik', async () => {
    const onClose = vi.fn()
    render(<SuccessBanner message="OK" onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Tutup notifikasi' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tidak merender tombol tutup tanpa onClose', () => {
    render(<SuccessBanner message="OK" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('EmptyState (ui/feedback)', () => {
  it('menampilkan ikon, judul, deskripsi, dan aksi', () => {
    const Icon = () => <svg data-testid="icon" />
    render(
      <EmptyState
        icon={Icon}
        title="Belum ada add-on"
        description="Tambahkan katalog pertama."
        action={<button>Tambah Add-on</button>}
      />,
    )

    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByText('Belum ada add-on')).toBeInTheDocument()
    expect(screen.getByText('Tambahkan katalog pertama.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tambah Add-on' })).toBeInTheDocument()
  })
})
