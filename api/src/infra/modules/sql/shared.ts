import {
  CannotCreateEntityIdMapError,
  EntityNotFoundError,
  QueryFailedError,
} from 'typeorm'

import {
  InvalidInputError,
  ResourceNotFoundError,
  Result,
  UnknownError,
} from '@/domain'

export function parseErrorType(error: Error): Error {
  if (error instanceof EntityNotFoundError) return new ResourceNotFoundError()
  if (
    error instanceof QueryFailedError ||
    error instanceof CannotCreateEntityIdMapError
  ) {
    return new InvalidInputError(error.message)
  }
  return new UnknownError(`Ocorreu um erro inesperado: ${error.message}`)
}

export function parseTypeORMError<T>(error: Error): Result<T> {
  if (error instanceof EntityNotFoundError) return Result.empty()
  if (
    error instanceof QueryFailedError ||
    error instanceof CannotCreateEntityIdMapError
  ) {
    return Result.error(InvalidInputError, error.message)
  }
  throw new UnknownError(`Ocorreu um erro inesperado: ${error.message}`)
}
