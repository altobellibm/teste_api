import { Order } from '@/domain/shared/Paginator'

export class OrderAdapter {
  static adaptOrder<T>(
    order: Order<T> | undefined,
    fieldMapping: Record<string, string>,
  ): Record<string, 'ASC' | 'DESC'> | undefined {
    if (!order) return undefined

    const adaptedOrder: Record<string, 'ASC' | 'DESC'> = {}

    Object.entries(order).forEach(([field, direction]) => {
      const mappedField = fieldMapping[field] || field
      adaptedOrder[mappedField] = direction as 'ASC' | 'DESC'
    })

    return adaptedOrder
  }
}
