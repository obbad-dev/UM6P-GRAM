export async function getPosts() {
  const response = await fetch('/api/posts')

  if (!response.ok)
    throw new Error('Failed to get posts')

  const data = await response.json()

  return data.items
}

export function createPost(content, file, onProgress) {
  const formData = new FormData()

  formData.append('content', content)

  if (file)
    formData.append('file', file)

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.open('POST', '/api/posts')

    xhr.upload.onprogress = (event) => {
      console.log(event.loaded, event.total)
      if (event.lengthComputable) {
        const percent = Math.round(
          (event.loaded / event.total) * 100
        )

        onProgress(percent)
      }
    }

    xhr.onload = () => {
      if (xhr.status === 201)
        resolve(JSON.parse(xhr.responseText))
      else
        reject(new Error('Failed to create post'))
    }

    xhr.onerror = () => {
      reject(new Error('Upload failed'))
    }

    xhr.send(formData)
  })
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