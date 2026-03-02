enum FileExtension {
  CSV = 'csv',
  XLS = 'xls',
  XLSX = 'xlsx',
}

type FileExtensions = { [key: string]: FileExtension }

export const FileExtensionsValues: FileExtensions = {
  'text/csv': FileExtension.CSV,
  'application/vnd.ms-excel': FileExtension.XLS,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    FileExtension.XLSX,
}
