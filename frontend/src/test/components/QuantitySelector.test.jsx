import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuantitySelector from '../../components/QuantitySelector'

describe('QuantitySelector', () => {
  it('menampilkan nilai saat ini', () => {
    render(<QuantitySelector quantity={3} onChange={() => {}} label="Driver" />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('menambah dan mengurangi nilai lewat onChange', async () => {
    const onChange = vi.fn()
    render(<QuantitySelector quantity={2} onChange={onChange} label="Driver" />)

    await userEvent.click(screen.getByRole('button', { name: 'Tambah Driver' }))
    expect(onChange).toHaveBeenCalledWith(3)

    await userEvent.click(screen.getByRole('button', { name: 'Kurangi Driver' }))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('menonaktifkan tombol kurangi pada nilai 0', () => {
    render(<QuantitySelector quantity={0} onChange={() => {}} label="Driver" />)
    expect(screen.getByRole('button', { name: 'Kurangi Driver' })).toBeDisabled()
  })

  it('menonaktifkan tombol tambah saat mencapai maksimum', () => {
    render(<QuantitySelector quantity={5} max={5} onChange={() => {}} label="Driver" />)
    expect(screen.getByRole('button', { name: 'Tambah Driver' })).toBeDisabled()
  })

  it('tidak memanggil onChange bila disabled prop aktif', async () => {
    const onChange = vi.fn()
    render(<QuantitySelector quantity={2} onChange={onChange} disabled label="Driver" />)

    await userEvent.click(screen.getByRole('button', { name: 'Tambah Driver' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('membulatkan nilai desimal dan negatif ke 0', () => {
    const { rerender } = render(<QuantitySelector quantity={-4} onChange={() => {}} label="Driver" />)
    expect(screen.getByText('0')).toBeInTheDocument()

    rerender(<QuantitySelector quantity={2.7} onChange={() => {}} label="Driver" />)
    expect(screen.getByText('2')).toBeInTheDocument()
  })
})
