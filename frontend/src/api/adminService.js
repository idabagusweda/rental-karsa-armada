import client from './client'

export async function getAdminPayments() {
  const response = await client.get('/api/admin/payments')
  return response.data?.data ?? response.data ?? []
}

export async function verifyPayment(paymentId) {
  const response = await client.put(`/api/admin/payments/${paymentId}/verify`)
  return response.data
}

export async function rejectPayment(paymentId, rejectionReason) {
  const response = await client.put(`/api/admin/payments/${paymentId}/reject`, {
    rejection_reason: rejectionReason
  })
  return response.data
}

export async function getAdminRentals(status = null) {
  const params = status ? { status } : {}
  const response = await client.get('/api/admin/rentals', { params })
  return response.data?.rentals ?? response.data?.data ?? response.data ?? []
}

export async function getAdminRentalDetail(rentalId) {
  const response = await client.get(`/api/admin/rentals/${rentalId}`)
  return response.data?.rental ?? response.data?.data ?? response.data
}

export async function handoverRental(rentalId) {
  const response = await client.put(`/api/admin/rentals/${rentalId}/handover`)
  return response.data
}

export async function getAdminReturns() {
  const response = await client.get('/api/admin/returns')
  return response.data?.data ?? response.data ?? []
}

export async function processReturn({ rentalItemId, returnDate, damageNotes, damageFine }) {
  const payload = {
    rental_item_id: rentalItemId,
    return_date: returnDate,
    damage_notes: damageNotes || null,
    damage_fine: damageFine ? Number(damageFine) : 0
  }
  const response = await client.post('/api/admin/returns', payload)
  return response.data
}

// === VEHICLES CRUD ===
export async function createAdminVehicle(formData) {
  const response = await client.post('/api/admin/vehicles', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return response.data
}

export async function updateAdminVehicle(vehicleId, formData) {
  const response = await client.post(`/api/admin/vehicles/${vehicleId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return response.data
}

export async function deleteAdminVehicle(vehicleId) {
  const response = await client.delete(`/api/admin/vehicles/${vehicleId}`)
  return response.data
}

// === CATEGORIES CRUD ===
export async function getAdminCategories() {
  const response = await client.get('/api/admin/categories')
  return response.data?.data ?? response.data ?? []
}

export async function createAdminCategory(data) {
  const response = await client.post('/api/admin/categories', data)
  return response.data
}

export async function updateAdminCategory(categoryId, data) {
  const response = await client.put(`/api/admin/categories/${categoryId}`, data)
  return response.data
}

export async function deleteAdminCategory(categoryId) {
  const response = await client.delete(`/api/admin/categories/${categoryId}`)
  return response.data
}

// === MASTER ADD-ONS CRUD ===
export async function getAdminAddons() {
  const response = await client.get('/api/admin/addons')
  return response.data?.data ?? response.data ?? []
}

export async function createAdminAddon(data) {
  const response = await client.post('/api/admin/addons', data)
  return response.data
}

export async function updateAdminAddon(addonId, data) {
  const response = await client.put(`/api/admin/addons/${addonId}`, data)
  return response.data
}

export async function updateAdminAddonStatus(addonId, isActive) {
  const response = await client.patch(`/api/admin/addons/${addonId}/status`, {
    is_active: isActive
  })
  return response.data
}

export async function deleteAdminAddon(addonId) {
  const response = await client.delete(`/api/admin/addons/${addonId}`)
  return response.data
}
