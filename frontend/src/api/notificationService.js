import client from './client'

/**
 * Mengambil daftar notifikasi milik pengguna yang sedang login.
 * @param {Object} params - { category, read, per_page, page }
 */
export async function getNotifications(params = {}) {
  const response = await client.get('/api/notifications', { params })
  return response.data?.data ?? response.data ?? []
}

/**
 * Mengambil jumlah notifikasi yang belum dibaca.
 */
export async function getUnreadNotificationCount() {
  const response = await client.get('/api/notifications/unread-count')
  return response.data?.unread_count ?? 0
}

/**
 * Menandai satu notifikasi sebagai sudah dibaca.
 * @param {string} id - UUID notifikasi
 */
export async function markNotificationAsRead(id) {
  const response = await client.patch(`/api/notifications/${id}/read`)
  return response.data
}

/**
 * Menandai semua notifikasi sebagai sudah dibaca.
 */
export async function markAllNotificationsAsRead() {
  const response = await client.patch('/api/notifications/read-all')
  return response.data
}

/**
 * Menghapus satu notifikasi.
 * @param {string} id - UUID notifikasi
 */
export async function deleteNotification(id) {
  const response = await client.delete(`/api/notifications/${id}`)
  return response.data
}

/**
 * Menghapus seluruh notifikasi.
 */
export async function deleteAllNotifications() {
  const response = await client.delete('/api/notifications')
  return response.data
}
