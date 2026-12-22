import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import EmptyState from '../../components/EmptyState'

const renderState = (props) =>
  render(
    <MemoryRouter>
      <EmptyState {...props} />
    </MemoryRouter>,
  )

describe('EmptyState', () => {
  it('menampilkan judul dan pesan', () => {
    renderState({ title: 'Keranjang kosong', message: 'Tambahkan kendaraan dulu.' })

    expect(screen.getByRole('heading', { name: 'Keranjang kosong' })).toBeInTheDocument()
    expect(screen.getByText('Tambahkan kendaraan dulu.')).toBeInTheDocument()
  })

  it('merender CTA sebagai tautan bila ctaLink diisi', () => {
    renderState({ title: 'Kosong', ctaText: 'Lihat armada', ctaLink: '/vehicles' })

    expect(screen.getByRole('link', { name: 'Lihat armada' })).toHaveAttribute('href', '/vehicles')
  })

  it('merender CTA sebagai tombol dan memanggil callback', async () => {
    let clicked = false
    renderState({
      title: 'Kosong',
      ctaText: 'Muat ulang',
      ctaOnClick: () => {
        clicked = true
      },
    })

    await userEvent.click(screen.getByRole('button', { name: 'Muat ulang' }))
    expect(clicked).toBe(true)
  })

  it('tidak merender CTA bila ctaText kosong', () => {
    renderState({ title: 'Kosong' })

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('memakai ikon bawaan ketika ikon tidak dikenal', () => {
    const { container } = renderState({ title: 'Kosong', icon: 'tidak-ada' })
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})
