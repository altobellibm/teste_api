export type Order<T> = {
  [P in keyof T]?: 'ASC' | 'DESC'
}

export type Paginator<T> = {
  limit: number
  offset: number
  order?: Order<T>
}

export type OrderByString<T> = `${Extract<keyof T, string>}:${'ASC' | 'DESC'}`

export function parseOrderBy<T>(
  orderBy: string,
  validFields: (keyof T)[],
): Order<T> {
  const [field, direction] = orderBy.split(':')

  if (!validFields.includes(field as keyof T)) {
    throw new Error(
      `Campo de ordenação inválido: ${field}. Campos válidos: ${validFields.join(', ')}`,
    )
  }

  if (!['ASC', 'DESC'].includes(direction?.toUpperCase())) {
    throw new Error(
      `Direção de ordenação inválida: ${direction}. Use ASC ou DESC`,
    )
  }

  return {
    [field]: direction.toUpperCase() as 'ASC' | 'DESC',
  } as Order<T>
}

export function createPaginator<T>(
  page?: string | number,
  size?: string | number,
  orderBy?: string,
  validOrderFields?: (keyof T)[],
): Paginator<T> {
  const pageNum = Number(page ?? 0)
  const sizeNum = Number(size ?? 10)

  const paginator: Paginator<T> = {
    limit: sizeNum,
    offset: pageNum * sizeNum,
  }

  if (orderBy && validOrderFields) {
    paginator.order = parseOrderBy<T>(orderBy, validOrderFields)
  }

  return paginator
}
