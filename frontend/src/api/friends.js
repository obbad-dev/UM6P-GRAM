export async function getFriends() {
  const response = await fetch('/api/friends')

  if (!response.ok)
    throw new Error('Failed to get friends')

  const data = await response.json()

  return data.items
}

export async function searchUsers(query, afterId = null) {
  const params = new URLSearchParams({ q: query })

  if (afterId !== null)
    params.set('afterId', afterId)

  const response = await fetch(`/api/users?${params}`)

  if (!response.ok)
    throw new Error('Failed to search users')

  return response.json()
}

export async function addFriend(id) {
  const response = await fetch(`/api/friends/${id}`, {
    method: 'PUT'
  })

  if (!response.ok)
    throw new Error('Failed to add friend')
}

export async function removeFriend(id) {
  const response = await fetch(`/api/friends/${id}`, {
    method: 'DELETE'
  })

  if (!response.ok)
    throw new Error('Failed to remove friend')
}