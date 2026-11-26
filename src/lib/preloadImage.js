const MAX_CACHE_SIZE = 30
const cache = new Map()

export function pruneImageCache(activeUrls = []) {
  const activeSet = new Set(activeUrls.filter(Boolean))
  for (const key of cache.keys()) {
    if (!activeSet.has(key)) {
      cache.delete(key)
    }
  }
}

export function preloadImage(url) {
  if (!url) return Promise.resolve(false)
  if (cache.has(url)) {
    // Refresh LRU order
    const existing = cache.get(url)
    cache.delete(url)
    cache.set(url, existing)
    return existing
  }

  const promise = new Promise((resolve) => {
    const image = new Image()
    let finished = false

    const finish = (loaded) => {
      if (finished) return
      finished = true
      if (!loaded || !image.naturalWidth) {
        resolve(false)
        return
      }
      if (typeof image.decode === 'function') {
        image.decode().then(() => resolve(true)).catch(() => resolve(true))
      } else {
        resolve(true)
      }
    }

    image.onload = () => finish(true)
    image.onerror = () => finish(false)
    image.src = url
    if (image.complete) finish(image.naturalWidth > 0)
  })

  if (cache.size >= MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value
    if (oldestKey) cache.delete(oldestKey)
  }

  cache.set(url, promise)
  promise.then((loaded) => {
    if (!loaded) cache.delete(url)
  })
  return promise
}
