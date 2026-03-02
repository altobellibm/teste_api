export function extractPathFromUrl(url: string): string {
  if (!url) {
    return ''
  }

  try {
    return new URL(url).pathname.substring(1)
  } catch (error) {
    return ''
  }
}

export function extractFileNameFromUrl(url: string): string {
  if (!url) {
    return ''
  }

  try {
    const parts = extractPathFromUrl(url).split('/')
    return parts.pop() ?? ''
  } catch (error) {
    return ''
  }
}
