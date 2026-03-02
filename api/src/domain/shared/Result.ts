import { Paginated } from './Base'
import { ErrorType } from './Errors'

export type Res<T> = [Error] | [undefined, T]
export type PromisedResult<T> = Promise<Res<T>>

export const emptyResult: Res<void> = [undefined, undefined]
export const emptyPagination: Res<Paginated<any>> = [undefined, [0, []]]
export const emptyPage = <T>(total: number): Res<Paginated<T>> => [
  undefined,
  [total, []],
]
export const filledPage = <T>(
  total: number,
  elements: T[],
): Res<Paginated<T>> => [undefined, [total, elements]]

export function syncResult<T>(executable: () => T): Res<T> {
  try {
    const result: T = executable()
    return [undefined, result as T]
  } catch (error) {
    return [error as Error]
  }
}

export async function asyncResult<T>(promise: Promise<T>): PromisedResult<T> {
  try {
    const result: Awaited<T> = await promise
    return [undefined, result as T]
  } catch (error) {
    if (error instanceof Error) {
      return [error]
    }
    return [new Error(error.message ?? 'unknown error')]
  }
}

/**
 * @deprecated
 */
type ResultError = {
  type: ErrorType
  message?: string
}

/**
 * @deprecated use Res<T> no lugar
 */
export class Result<T> {
  private readonly val?: T
  public readonly errorType?: ErrorType
  public readonly errorMessage?: string

  private constructor(construct?: {
    val?: T
    errorType?: ErrorType
    errorMessage?: string
  }) {
    this.val = construct?.val
    this.errorType = construct?.errorType
    this.errorMessage = construct?.errorMessage
  }

  public get isErrored(): boolean {
    return this.errorType !== undefined
  }

  public get hasValue(): boolean {
    if (this.isErrored) return false
    return this.val !== undefined
  }

  public get value(): T {
    return this.val!
  }

  /**
   * Retorna um Result válido (COM value e SEM error)
   */
  public static from<T>(value: T): Result<T> {
    return new Result<T>({ val: value })
  }

  /**
   * Retorna um Result vazio (SEM value e SEM error)
   */
  public static empty<T>(): Result<T> {
    return new Result<T>()
  }

  /**
   * Retorna um Result com erro (SEM value e COM error)
   */
  public static error<T>(type: ErrorType, message?: string): Result<T> {
    return new Result<T>({ errorType: type, errorMessage: message })
  }

  /**
   * @deprecated use Res<T> no lugar
   * Cascateia o Result com erro, criando um novo Result "casteado"
   *
   * Se nenhum error for enviado, copiará o erro atual
   */
  public fallthrough<B>(options?: ResultError): Result<B> {
    const errorType = options?.type ?? this.errorType
    const errorMessage = options?.message ?? this.errorMessage
    return new Result<B>({ errorType, errorMessage })
  }
}
