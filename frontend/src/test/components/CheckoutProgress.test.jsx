import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import CheckoutProgress from '../../components/CheckoutProgress'

describe('CheckoutProgress', () => {
  it('menampilkan ketiga tahap', () => {
    render(<CheckoutProgress active={1} />)

    expect(screen.getByText('Keranjang')).toBeInTheDocument()
    expect(screen.getByText('Checkout')).toBeInTheDocument()
    expect(screen.getByText('Selesai')).toBeInTheDocument()
  })

  it('menandai tahap aktif dengan aria-current', () => {
    render(<CheckoutProgress active={2} />)

    const current = screen.getByText('Checkout').closest('li')
    expect(current).toHaveAttribute('aria-current', 'step')
  })

  it('tahap sebelumnya tidak ditandai aktif', () => {
    render(<CheckoutProgress active={3} />)

    const first = screen.getByText('Keranjang').closest('li')
    expect(first).not.toHaveAttribute('aria-current')
  })

  it('menu default adalah tahap 1', () => {
    render(<CheckoutProgress />)

    expect(screen.getByText('Keranjang').closest('li')).toHaveAttribute('aria-current', 'step')
  })
})
