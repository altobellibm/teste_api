import { Operation } from '@/domain'

export type BooleanOperation = 'AND' | 'OR' | 'NOT'

export interface BooleanSearchTerm {
  term: string
  operation?: BooleanOperation
  isNegated?: boolean
}

export interface ParsedBooleanSearch {
  terms: BooleanSearchTerm[]
  hasOperators: boolean
}

export class BooleanSearchParser {
  private static readonly OPERATORS = ['AND', 'OR', 'NOT'] as const
  private static readonly OPERATOR_REGEX = /\b(and|or|not)\b/gi

  static parse(searchString: string): ParsedBooleanSearch {
    if (!searchString?.trim()) {
      return { terms: [], hasOperators: false }
    }

    const normalizedString = searchString.trim()
    const hasOperators = this.OPERATOR_REGEX.test(normalizedString)

    if (!hasOperators) {
      return {
        terms: [{ term: normalizedString }],
        hasOperators: false,
      }
    }

    const tokens = this.tokenize(normalizedString)
    const terms = this.buildTerms(tokens)

    return {
      terms,
      hasOperators: true,
    }
  }

  private static tokenize(searchString: string): string[] {
    const tokens = searchString
      .split(this.OPERATOR_REGEX)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)

    const result: string[] = []
    const operators = searchString.match(this.OPERATOR_REGEX) || []
    let operatorIndex = 0

    for (let i = 0; i < tokens.length; i++) {
      if (this.isOperator(tokens[i])) {
        result.push(tokens[i].toUpperCase())
        continue
      }

      result.push(tokens[i])

      const hasMoreTokens = i < tokens.length - 1
      const hasMoreOperators = operatorIndex < operators.length

      if (!hasMoreTokens || !hasMoreOperators) {
        continue
      }

      const nextOperator = operators[operatorIndex]?.toUpperCase()

      if (!nextOperator || result.includes(nextOperator)) {
        continue
      }

      result.push(nextOperator)
      operatorIndex++
    }

    return result
  }

  private static buildTerms(tokens: string[]): BooleanSearchTerm[] {
    const terms: BooleanSearchTerm[] = []
    let currentOperation: BooleanOperation | undefined
    let isNegated = false

    for (const token of tokens) {
      if (this.isOperator(token)) {
        const operation = token.toUpperCase() as BooleanOperation

        if (operation === 'NOT') {
          isNegated = true
          continue
        }

        currentOperation = operation
        continue
      }

      terms.push({
        term: token,
        operation: currentOperation,
        isNegated,
      })

      currentOperation = undefined
      isNegated = false
    }

    return terms
  }

  private static isOperator(token: string): boolean {
    return this.OPERATORS.includes(token.toUpperCase() as BooleanOperation)
  }

  static buildContentFilter(content: string): Operation<string> | string {
    const parsedSearch = this.parse(content)

    if (!parsedSearch.hasOperators) {
      return { ILike: `%${content}%` }
    }

    const conditions = this.buildConditions(parsedSearch.terms)

    if (conditions.length === 1) {
      return conditions[0]
    }

    const hasOrOperations = parsedSearch.terms.some((t) => t.operation === 'OR')

    return hasOrOperations ? { Or: conditions } : { And: conditions }
  }

  private static buildConditions(
    terms: BooleanSearchTerm[],
  ): Operation<string>[] {
    return terms.map((term) => {
      const iLikeCondition: Operation<string> = { ILike: `%${term.term}%` }

      return term.isNegated ? { Not: iLikeCondition } : iLikeCondition
    })
  }
}
