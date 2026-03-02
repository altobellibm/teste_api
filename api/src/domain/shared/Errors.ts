export type ErrorType = new (...args: any[]) => Error

export class ResourceNotFoundError extends Error {}
export class InvalidInputError extends Error {}
export class InvalidImageError extends Error {}
export class UnknownError extends Error {}

export class Errors {
  static matchError(match: Error, incoming: ErrorType): boolean {
    return match instanceof incoming
  }

  static match(match: ErrorType, incoming?: ErrorType): boolean {
    if (!incoming) return false
    return incoming === match || incoming instanceof match
  }

  static any(matches: ErrorType[], incoming?: ErrorType): boolean {
    if (!incoming) return false
    return matches.some((match: ErrorType) => Errors.match(match, incoming))
  }
}
