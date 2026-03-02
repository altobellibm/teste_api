import { filledPage as filledPageDomain, Paginated, Res } from '@/domain'

export abstract class BaseEntity<T> {
  abstract get model(): T
}

export const filledPage = <A, T extends BaseEntity<A>>(
  total: number,
  elements: T[],
): Res<Paginated<A>> => {
  const parsedValues = elements.map((element: T) => element.model)
  const filledPagination = filledPageDomain(total, parsedValues)
  return filledPagination
}
