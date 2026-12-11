export function calculateAddonLineTotal(addon, quantity, totalDays) {
  const unitPrice = Number(addon.unit_price ?? addon.price ?? 0)
  const durationFactor = addon.price_type === 'per_day' ? Math.max(1, Number(totalDays) || 1) : 1
  return unitPrice * Math.max(0, Number(quantity) || 0) * durationFactor
}

export function resolveCartAddons(selectedAddons = [], catalog = [], totalDays = 1) {
  // Katalog null = masih dimuat: pakai harga tersimpan agar kartu tidak
  // sempat menandai layanan aktif sebagai tidak tersedia.
  const pendingCatalog = catalog === null

  return (Array.isArray(selectedAddons) ? selectedAddons : []).map(selected => {
    const selectedName = selected.addon_name || selected.name || ''
    const master = pendingCatalog ? null : catalog.find(addon => (
      (selected.addon_id && String(addon.id) === String(selected.addon_id))
      || addon.name?.trim().toLowerCase() === selectedName.trim().toLowerCase()
    ))

    const quantity = Math.max(1, Math.floor(Number(selected.quantity) || 1))

    if (pendingCatalog) {
      return { ...selected, addon_name: selectedName, quantity, unavailable: false }
    }

    if (!master) {
      // Data lama tetap terlihat, tetapi tidak bisa dikirim sebagai add-on baru tanpa master aktif.
      return {
        ...selected,
        addon_id: null,
        addon_name: selectedName || 'Add-on tidak tersedia',
        quantity,
        price: Number(selected.price || 0),
        unavailable: true,
      }
    }

    const resolved = {
      ...master,
      addon_id: master.id,
      addon_name: master.name,
      quantity,
      unit_price: Number(master.price || 0),
      price_type: master.price_type,
      unavailable: false,
    }

    return {
      ...resolved,
      price: calculateAddonLineTotal(resolved, quantity, totalDays),
    }
  })
}

export function getCartAddonQuantity(selectedAddons = [], addonId) {
  const match = selectedAddons.find(addon => String(addon.addon_id) === String(addonId))
  return match ? Math.max(0, Number(match.quantity) || 0) : 0
}
