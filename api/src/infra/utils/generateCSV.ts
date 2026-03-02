import { InvalidInputError, PromisedResult } from '@/domain'
import * as XLSX from 'xlsx'

const truncateCellContent = (
  data: Record<string, any>[],
): Record<string, any>[] => {
  return data.map((item) => {
    const processedItem: Record<string, any> = {}
    for (const key in item) {
      const value = item[key]
      if (typeof value === 'string' && value.length > 32767) {
        processedItem[key] = value.substring(0, 32767)
      } else {
        processedItem[key] = value
      }
    }
    return processedItem
  })
}

export async function generateExcel(
  data: Record<string, any>[],
  headers: string[],
): PromisedResult<Buffer> {
  if (headers.length === 0) {
    return [
      new InvalidInputError(
        'Não foi possível determinar os cabeçalhos para exportar.',
      ),
    ]
  }

  if (data.length === 0) {
    return [
      new InvalidInputError('Não foi encontrado nenhum elemento para exportar'),
    ]
  }

  try {
    const processedData = truncateCellContent(data)

    const worksheet = XLSX.utils.json_to_sheet(processedData, {
      header: headers,
      skipHeader: false,
    })

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Menções')
    const buffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    })
    return [undefined, buffer]
  } catch (error) {
    return [error instanceof Error ? error : new Error('Erro ao gerar Excel')]
  }
}
