import client from './client'

export async function getAddons() {
  const response = await client.get('/api/addons')
  return response.data?.data ?? response.data ?? []
}
