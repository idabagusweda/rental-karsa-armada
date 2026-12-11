import { diffInDays } from './dates'
import { DP_RATE } from '../data/addons'
import { resolveCartAddons } from './cartAddons'

// Satu-satunya perhitungan harga pelanggan. Backend tetap sumber nilai final.
export function getItemDays(item = {}) {
  if (!item.start_date || !item.end_date) return 0
  // Backend menghitung sewa hari yang sama sebagai 1 hari.
  return Math.max(1, diffInDays(item.end_date, item.start_date))
}

function normalizeAddons(addons = []) {
  return addons.map(addon => ({
    ...addon,
    addon_name: addon.addon_name || addon.name || 'Layanan tambahan',
    quantity: Math.max(1, Number(addon.quantity) || 1),
    price: Number(addon.price || 0),
  }))
}

// Baris dari isi keranjang: harga add-on mengikuti katalog aktif.
export function buildCartLine(item, addonCatalog = []) {
  const days = getItemDays(item)
  const addons = resolveCartAddons(item.addons || [], addonCatalog, days)
  const addonsCost = addons.reduce((sum, addon) => sum + Number(addon.price || 0), 0)
  const legacyAddonsCost = (item.addons || []).reduce((sum, addon) => sum + Number(addon.price || 0), 0)
  const baseSubtotal = Math.max(0, Number(item.subtotal || 0) - legacyAddonsCost)
  const dailyRate =
    Number(item.daily_rate) ||
    (days > 0 ? Number(item.rental_subtotal || baseSubtotal) / days : 0)

  const rentalSubtotal = dailyRate * days
  return {
    ...item,
    days,
    dailyRate,
    addons,
    addonsCost,
    rentalSubtotal,
    subtotal: rentalSubtotal + addonsCost,
  }
}

// Baris dari respons server (checkout selesai / pembayaran ulang).
export function buildServerLine(item = {}) {
  const days = Number(item.total_days) || getItemDays(item)
  const addons = normalizeAddons(item.addons || [])
  const addonsCost = addons.reduce((sum, addon) => sum + Number(addon.price || 0), 0)
  const subtotal = Number(item.subtotal || 0)
  const rentalSubtotal = Math.max(0, subtotal - addonsCost)
  const dailyRate = Number(item.daily_rate || item.vehicle?.daily_rate) || (days > 0 ? rentalSubtotal / days : 0)

  return {
    ...item,
    name: item.name || item.vehicle?.name || 'Kendaraan',
    days,
    dailyRate,
    addons,
    addonsCost,
    rentalSubtotal,
    subtotal,
  }
}

export function summarizeLines(lines = [], serverGrandTotal) {
  const rentalSubtotal = lines.reduce((sum, line) => sum + Number(line.rentalSubtotal || 0), 0)
  const addonsCost = lines.reduce((sum, line) => sum + Number(line.addonsCost || 0), 0)
  const computedTotal = rentalSubtotal + addonsCost
  const grandTotal = Number.isFinite(Number(serverGrandTotal)) ? Number(serverGrandTotal) : computedTotal
  // Backend menolak DP di bawah 30%; bulatkan ke atas agar tidak kurang.
  const dp = Math.ceil(grandTotal * DP_RATE)

  return {
    rentalSubtotal,
    addonsCost,
    computedTotal,
    grandTotal,
    dp,
    remaining: Math.max(0, grandTotal - dp),
  }
}

export function hitungTotal({ dailyRate, start, end, selectedAddonQuantities = {}, addonsList = [] }) {
  if (!start || !end) {
    return { totalDays: 0, subtotal: 0, addonsCost: 0, grandTotal: 0, dp: 0, addonsDetail: [] }
  }

  const totalDays = Math.max(1, diffInDays(end, start))
  const subtotal = Number(dailyRate || 0) * totalDays
  let addonsCost = 0
  const addonsDetail = []

  for (const [addonId, selectedQuantity] of Object.entries(selectedAddonQuantities)) {
    const quantity = Math.max(0, Math.floor(Number(selectedQuantity) || 0))
    const addon = addonsList.find(item => String(item.id) === String(addonId))
    if (!addon || quantity === 0) continue

    const unitPrice = Number(addon.price || 0)
    const durationFactor = addon.price_type === 'per_day' ? totalDays : 1
    const lineTotal = unitPrice * quantity * durationFactor
    addonsCost += lineTotal
    addonsDetail.push({
      addon_id: addon.id,
      addon_name: addon.name,
      quantity,
      unit_price: unitPrice,
      price_type: addon.price_type,
      price: lineTotal,
    })
  }

  const grandTotal = subtotal + addonsCost
  const dp = Math.ceil(grandTotal * DP_RATE)

  return { totalDays, subtotal, addonsCost, grandTotal, dp, addonsDetail }
}
