import {
  And,
  Between,
  Equal,
  FindOperator,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  ArrayOverlap,
  LessThan,
  MoreThan,
  Not,
  Or,
  Raw,
  Like,
} from 'typeorm'
import { Condition, Filter, Operation, Operator, OperatorValue } from '@/domain'

export class TypeOrmFilterAdapter {
  public static adapt<T>(filter: Filter<T>): FindOptionsWhere<T> | undefined {
    const where: FindOptionsWhere<T> = {}

    for (const [filterKey, filterValue] of Object.entries(filter)) {
      if (filterValue === null || filterValue === undefined) {
        continue
      }

      if (
        typeof filterValue !== 'object' ||
        filterValue instanceof Date ||
        filterValue instanceof Array
      ) {
        where[filterKey] = filterValue
        continue
      }

      const parsedNestedCondition = this.#parseNestedCondition(
        filterValue as Condition<keyof T>,
      )

      if (!parsedNestedCondition) return
      where[filterKey] = parsedNestedCondition
    }

    if (!Object.values(where).length) return undefined
    return where
  }

  public static appendAlias(entry: any, alias: string): { [K: string]: any } {
    const result: { [K: string]: any } = {}

    for (const key in entry) {
      if (Object.prototype.hasOwnProperty.call(entry, key)) {
        const newKey = `${alias}.${key}`
        result[newKey] = entry[key]
      }
    }

    return result
  }

  static #parseNestedCondition<T>(
    condition: Condition<T>,
  ): FindOperator<T> | null {
    for (const [conditionKey, conditionValue] of Object.entries(condition)) {
      if (conditionValue === null || conditionValue === undefined) {
        continue
      }

      const operator = conditionKey as Operator

      if (![Operator.Or, Operator.And].includes(operator)) {
        return this.#mapOperatorToFindOperator<T>(
          operator,
          conditionValue as OperatorValue<T, Operator>,
        )
      }

      const operations = conditionValue as Operation<T>[]
      const nestedOperators = operations
        .map((operation) => {
          return this.#parseNestedCondition(operation as Condition<T>)
        })
        .filter((op) => op !== null) as FindOperator<T>[]

      if (!nestedOperators.length) continue
      if (operator === Operator.Or) return Or(...nestedOperators)
      return And(...nestedOperators)
    }

    return null
  }

  static #mapOperatorToFindOperator<T>(
    operator: Operator,
    value: OperatorValue<T, Operator>,
  ): FindOperator<T> {
    switch (operator) {
      case Operator.IsNull:
        return IsNull()
      case Operator.IsNotNull:
        return Not(IsNull())
      case Operator.Not:
        const innerOperation = this.#parseNestedCondition(value as Condition<T>)
        if (!innerOperation) {
          throw new Error('Invalid Not operation: no inner condition found')
        }
        return Not(innerOperation)
      case Operator.Like:
        return Like(value as string as T)
      case Operator.ILike:
        return ILike(value as string as T)
      case Operator.Equal:
        return Equal(value as T)
      case Operator.NotEqual:
        return Not(Equal(value as T))
      case Operator.MoreThan:
        return MoreThan(value as T)
      case Operator.LessThan:
        return LessThan(value as T)
      case Operator.In:
        return In(value as T[])
      case Operator.NotIn:
        return Not(In(value as T[]))
      case Operator.Between:
        const [from, to] = value as T[]
        return Between(from, to)
      case Operator.Mod:
        const [divisor, remainder] = value as [number, number]
        return Raw((alias) => `${alias} % ${divisor} = ${remainder}`)
      case Operator.ArrayOverlap:
        return ArrayOverlap(value as any[]) as FindOperator<T>
      case Operator.ArrayNotOverlap:
        return Not(ArrayOverlap(value as any[])) as FindOperator<T>
      default:
        throw new Error(`Unsupported operator: ${operator}`)
    }
  }

  static #convertArray<T>(
    input: (FindOperator<T> | null)[],
  ): FindOperator<T>[] | null {
    const filtered = input.filter(
      (item): item is FindOperator<T> => item !== null,
    )
    return filtered.length > 0 ? filtered : null
  }
}
