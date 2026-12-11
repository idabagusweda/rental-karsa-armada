import client from './client'

function normalize(data) {
  return data.data ?? data
}

// Adaptor from backend response to match frontend expectations
function adaptVehicle(v) {
  return {
    ...v,
    daily_rate: Number(v.daily_rate),
    average_rating: v.reviews_avg_rating !== null ? Number(v.reviews_avg_rating) : null,
    category_id: v.category?.id || v.category_id,
    category_name: v.category ? v.category.name : null,
    reviews_count: Array.isArray(v.reviews) ? v.reviews.length : v.reviews_count,
  }
}

// In-memory cache for categories
let cachedCategories = null

export async function getCategories() {
  if (cachedCategories) {
    return cachedCategories
  }

  const response = await client.get('/api/categories')
  const categories = normalize(response.data)

  // Format the name: remove long text in parentheses (e.g. "Multi-Purpose Vehicle (MPV)" -> "MPV")
  cachedCategories = categories.map(c => {
    let name = c.name
    const match = name.match(/\(([^)]+)\)/)
    if (match) {
      name = match[1]
    }
    return { ...c, name }
  })

  return cachedCategories
}

export async function getVehicles() {
  const response = await client.get('/api/vehicles')
  const vehicles = normalize(response.data)
  return vehicles.map(adaptVehicle)
}

export async function getVehicleById(id) {
  const response = await client.get(`/api/vehicles/${id}`)
  return adaptVehicle(normalize(response.data))
}

export async function getBookedDates(vehicleId) {
  try {
    const response = await client.get(`/api/vehicles/${vehicleId}/booked-dates`)
    return normalize(response.data)
  } catch (error) {
    // Fail silently agar kalender tidak crash jika endpoint error
    console.warn('Could not fetch booked dates:', error)
    return []
  }
}

export async function createReview({ rentalItemId, rating, comment }) {
  const response = await client.post('/api/reviews', {
    rental_item_id: rentalItemId,
    rating: Number(rating),
    comment: comment?.trim() || null
  })
  return response.data
}
