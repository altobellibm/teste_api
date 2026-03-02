export function extractPathFromUrl(url: string): string {
  try {
    return new URL(url).pathname.substring(1)
  } catch (error) {
    console.error('URL inválida:', error)
    return ''
  }
}
