export async function getPosts() {
  const response = await fetch('/api/posts')

  if (!response.ok)
    throw new Error('Failed to get posts')

  const data = await response.json()

  return data.items
}

export async function createPost(content, file) {
  const formData = new FormData()

  formData.append('content', content)

  if (file)
    formData.append('file', file)

  const response = await fetch('/api/posts', {
    method: 'POST',
    body: formData
  })

  if (!response.ok)
    throw new Error('Failed to create post')

  return await response.json()
}

export async function likePost(id) {
  const response = await fetch(`/api/posts/${id}/like`, {
    method: 'PUT'
  })

  if (!response.ok)
    throw new Error('Failed to like post')
}

export async function unlikePost(id) {
  const response = await fetch(`/api/posts/${id}/like`, {
    method: 'DELETE'
  })

  if (!response.ok)
    throw new Error('Failed to unlike post')
}

export async function deletePost(id) {
  const response = await fetch(`/api/posts/${id}`, {
    method: 'DELETE'
  })

  if (!response.ok)
    throw new Error('Failed to delete post')
}

export async function updatePost(id, content) {
  const response = await fetch(`/api/posts/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content })
  })

  if (!response.ok)
    throw new Error('Failed to update post')

  return await response.json()
}

export async function getPost(id) {
  const response = await fetch(`/api/posts/${id}`)

  if (!response.ok)
    throw new Error('Failed to get post')

  return await response.json()
}