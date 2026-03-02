export class Str {
  private constructor(public readonly value?: string) {}

  /** @description will convert the number to string if a number is provided */
  static from(input?: string | number): Str {
    if (!input) return new Str()

    const parsedValue = String(input)
    if (!parsedValue.length || parsedValue.trim() === '') return new Str()
    return new Str(parsedValue)
  }

  get val(): string {
    return this.value ?? ''
  }

  get initCap(): string {
    return (
      this.value
        ?.toLowerCase()
        .split(' ')
        .map(
          (word: string): string =>
            word.charAt(0).toUpperCase() + word.slice(1),
        )
        .join(' ') ?? ''
    )
  }

  get masked(): string | undefined {
    if (!this.value) return
    const visibleCharts = 5
    if (this.value.length <= visibleCharts) return this.value

    const visiblePart = this.value.slice(0, visibleCharts)
    const hiddenPart = '*'.repeat(this.value.length - visibleCharts)
    return `${visiblePart}${hiddenPart}`
  }

  get isBlank(): boolean {
    if (this.value === undefined) return true
    if (this.value === null) return true
    if (!this.value.length) return true
    if (this.value.trim() === '') return true
    return false
  }

  get bool(): boolean {
    return (
      this.value?.toLowerCase() === 'true' || this.value?.toLowerCase() === 't'
    )
  }
}
