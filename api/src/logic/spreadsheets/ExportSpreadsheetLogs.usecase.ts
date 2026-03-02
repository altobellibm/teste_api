import {
  Context,
  Keys,
  PromisedResult,
  StgAddInput,
  StgGetUrlInput,
  StorageProvider,
} from '@/domain'
import { UploadDAO } from '@/domain/Upload'
import { generateExcel } from '@/infra/utils/generateCSV'
import { IDGenerator } from '../shared'

export class ExportSpreadsheetLogsUseCase {
  private readonly uploadDAO: UploadDAO
  private readonly storageProvider: StorageProvider
  private readonly idGenerator: IDGenerator

  constructor(constructor: {
    uploadDAO: UploadDAO
    storageProvider: StorageProvider
    idGenerator: IDGenerator
  }) {
    this.uploadDAO = constructor.uploadDAO
    this.storageProvider = constructor.storageProvider
    this.idGenerator = constructor.idGenerator
  }

  private formatTuple(tuple: string | object): string {
    try {
      const tupleObject = this.parseTupleToObject(tuple)
      return JSON.stringify(tupleObject, null, 2)
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'formato inválido'
      return `[Erro ao processar tupla: ${errorMessage}]`
    }
  }

  private parseTupleToObject(
    tuple: string | object,
  ): Record<string, unknown> | string {
    if (this.isValidObject(tuple)) {
      return tuple as Record<string, unknown>
    }

    if (typeof tuple === 'string') {
      return this.parseStringTuple(tuple)
    }

    return String(tuple || '')
  }

  private isValidObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
  }

  private parseStringTuple(
    tupleString: string,
  ): Record<string, unknown> | string {
    try {
      const parsed = JSON.parse(tupleString)
      return typeof parsed === 'object' && parsed !== null ?
          (parsed as Record<string, unknown>)
        : tupleString
    } catch {
      return tupleString
    }
  }

  async execute(ctx: Context, uploadID: string): PromisedResult<string> {
    const [error, upload] = await this.uploadDAO.fetchOne(ctx, uploadID)

    if (error) return [error]
    if (!upload.logs?.length) {
      return [new Error('Nenhum log disponível para exportação')]
    }

    const logHeaders = [
      'ID Post',
      'Canal',
      'Tupla',
      'Clipadora',
      'Log',
      'Data Upload',
      'Nome Arquivo',
    ]

    const logsData = upload.logs.map((log) => {
      const formattedTuple = this.formatTuple(log.tuple)
      const parsedTuple = formattedTuple.replace(/\\n/g, '\n')

      return {
        'ID Post': log.postID,
        Canal: log.channelName,
        Tupla: parsedTuple,
        Clipadora: log.clipperName,
        Log: log.log,
        'Data Upload': upload.createdAt.toISOString(),
        'Nome Arquivo': upload.originalFileName,
      }
    })

    const [errorExcel, excelBuffer] = await generateExcel(logsData, logHeaders)
    if (errorExcel) return [errorExcel]

    const fileName = `errors_${upload.fileName}_${Date.now()}.xlsx`

    const storageAddInput: StgAddInput = {
      container: Keys.BucketSpreadsheet,
      companyID: upload.companyID,
      fileID: this.idGenerator.deterministic(upload.id),
      fileName,
      fileContent: excelBuffer,
      mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: excelBuffer.length,
    }

    const [storageError] = await this.storageProvider.add(ctx, storageAddInput)
    if (storageError) return [storageError]

    const storageGetInput: StgGetUrlInput = {
      container: Keys.BucketSpreadsheet,
      key: `${upload.companyID}/${fileName}`,
      expires: Keys.MentionsSpreadsheetUrlExpiresInSeconds,
    }

    const [urlError, fileUrl] = await this.storageProvider.getURL(
      ctx,
      storageGetInput,
    )
    if (urlError) return [urlError]

    return [undefined, fileUrl]
  }
}
