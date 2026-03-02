import { Session, SessionCtxKey } from '@/domain/Session'

import { Result } from './Result'

export class Context {
  constructor(
    private readonly contextID: string,
    private readonly metadata: Map<string, any> = new Map<string, any>(),
  ) {}

  static dummy(): Context {
    return new Context('dummy')
  }

  get id(): string {
    return this.contextID
  }

  /**
   * Caso seja chamado em um contexto público, um erro será lançado,
   * pois somente endpoints privados possuem sessão ativa.
   * @throws {Error}
   */
  get session(): Session {
    const rSession = this.value<Session>(SessionCtxKey)
    if (!rSession.hasValue) {
      throw new Error('Contexto não autenticado!')
    }
    return rSession.value
  }

  add(key: string, value: any): Context {
    const newMap = this.deepCopy(this.metadata)
    newMap.set(key, value)
    return new Context(this.contextID, newMap)
  }

  has(key: string): boolean {
    return this.metadata.has(key)
  }

  value<T>(key: string): Result<T> {
    if (!this.metadata.has(key)) {
      return Result.empty()
    }
    return Result.from<T>(this.metadata.get(key))
  }

  private deepCopy(input: Map<string, any>): Map<string, any> {
    const newMap = new Map<string, any>()
    for (const [key, value] of input) {
      if (value instanceof Map) {
        newMap.set(key, this.deepCopy(value as Map<string, any>))
      } else {
        newMap.set(key, value)
      }
    }
    return newMap
  }
}
