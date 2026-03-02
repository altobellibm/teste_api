import { Order, Paginator } from '@/domain'
import { BadRequestException } from '@nestjs/common'

function sanitizeParams<T>(param: any): T {
  return Array.isArray(param) ? param[0] : param
}

export function getPaginator<T>(
  page: string | number,
  size: string | number,
  orderBy?: string,
): Paginator<T> {
  const sanitizedSize = sanitizeParams<string | number>(size)
  const sanitizedPage = sanitizeParams<string | number>(page)

  const parsedSize = Number(sanitizedSize)
  const parsedPage = Number(sanitizedPage)
  if (isNaN(parsedSize) || isNaN(parsedPage)) throw new BadRequestException()

  const offset: number = (parsedPage > 0 ? parsedPage - 1 : 0) * parsedSize
  const order = orderBy ? splitOrderParam<T>(orderBy) : undefined
  return {
    limit: parsedSize,
    offset: offset > 0 ? offset : 0,
    order,
  }
}

function splitOrderParam<T>(queryParam: string): Order<T> | undefined {
  // Verificar se não existem mais de 1 order
  const orderParams = queryParam.split(',')
  const parsedOrders: Order<T> = {}
  for (const orderParam of orderParams) {
    const [field, direction] = orderParam.split(':')
    if (
      field &&
      direction &&
      ['ASC', 'DESC'].includes(direction.toUpperCase())
    ) {
      Object.assign(parsedOrders, {
        [field]: direction.toUpperCase() as 'ASC' | 'DESC',
      })
    }
  }
  if (!Object.keys(parsedOrders).length) return
  return parsedOrders
}
