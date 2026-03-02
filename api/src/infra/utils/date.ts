import { format, parse } from 'date-fns'

export function dateToString(date: Date, formatStr?: string): string {
  const formatPattern = formatStr ?? 'dd/MM/yyyy'
  const dateStr =
    typeof date === 'string' ? date : date.toISOString().substring(0, 10)
  return format(new Date(dateStr + ' 00:00'), formatPattern)
}

export function stringToDate(dateString: string, formatStr?: string): Date {
  const formatPattern = formatStr ?? 'dd/MM/yyyy'
  return parse(dateString, formatPattern, new Date())
}
