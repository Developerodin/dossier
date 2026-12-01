export const isAbsoluteHttpUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return false

  try {
    const url = new URL(trimmed)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const absoluteHttpUrls = (values: Array<string | null | undefined>): string[] => {
  const urls: string[] = []

  for (const value of values) {
    if (!isAbsoluteHttpUrl(value)) continue
    const url = value.trim()
    if (!urls.includes(url)) urls.push(url)
  }

  return urls
}
