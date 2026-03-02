import {
  Context,
  EventsProducerProvider,
  Keys,
  PromisedResult,
  StgAddInput,
  StorageProvider,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { Upload, UploadDAO, UploadStatus } from '@/domain/Upload'

import { parseErrorType } from '@/infra/modules/sql'

import { CompanyClipperDAO } from '@/domain/CompanyClipper'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { FileExtensionsValues } from '@/domain/shared'
import { ApplicationError, IDGenerator, InvalidInputError } from '../shared'

export type UploadFile = {
  content: Buffer
  originalName: string
  mime: string
  size: number
}

export type UploadSpreadsheetInput = {
  companyID: string
  companyClipperID: string
  file: UploadFile
}

type BrokerMessage = {
  uploadID: string
  companyID: string
  dataSourceID: number
  clipperID: string
  fileName: string
}

export class UploadSpreadsheetUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly healthCheckDAO: HealthCheckDAO
  private readonly uploadDAO: UploadDAO
  private readonly companyClipperDAO: CompanyClipperDAO
  private readonly storageProvider: StorageProvider
  private readonly brokerProvider: EventsProducerProvider

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    healthCheckDAO: HealthCheckDAO
    uploadDAO: UploadDAO
    companyClipperDAO: CompanyClipperDAO
    storageProvider: StorageProvider
    brokerProvider: EventsProducerProvider
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.healthCheckDAO = constructor.healthCheckDAO
    this.uploadDAO = constructor.uploadDAO
    this.companyClipperDAO = constructor.companyClipperDAO
    this.storageProvider = constructor.storageProvider
    this.brokerProvider = constructor.brokerProvider
  }

  async execute(
    ctx: Context,
    input: UploadSpreadsheetInput,
  ): PromisedResult<Upload> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) {
      return [
        new ApplicationError(
          `ocorreu um erro ao carregar a empresa ${input.companyID}`,
        ),
      ]
    }

    const [healthCheckError, healthCheck] = await this.healthCheckDAO.fetch(
      ctx,
      company.internalID,
    )
    if (healthCheckError) {
      return [
        new ApplicationError(
          `ocorreu um erro ao executar o health check da empresa ${input.companyID}`,
        ),
      ]
    }
    if (!healthCheck.isHealthy) {
      return [
        new ApplicationError(
          `health check da empresa ${input.companyID} não aprovado!`,
        ),
      ]
    }

    const [error, buildResponse] = await this.buildUpload(ctx, input)
    if (error) return [error]
    const [upload, clipperID, dataSourceID] = buildResponse
    const [storageError] = await this.addToStorage(
      ctx,
      upload!,
      input.file.content,
      input.file.mime,
      input.file.size,
    )
    if (storageError) return [storageError]
    const message = {
      uploadID: upload.id,
      companyID: input.companyID,
      clipperID,
      dataSourceID,
      fileName: upload.fileName,
    }
    const [brokerError] = await this.brokerProvider.send<BrokerMessage>(
      ctx,
      Keys.QueueSpreadSheetUploaded,
      message,
    )
    if (brokerError) return [brokerError]
    return [undefined, upload]
  }

  private async buildUpload(
    ctx: Context,
    input: UploadSpreadsheetInput,
  ): PromisedResult<[Upload, string, number]> {
    const [ccError, companyClipper] = await this.companyClipperDAO.fetchOne(
      ctx,
      {
        id: input.companyClipperID,
      },
    )
    if (ccError) return [ccError]
    const clipper = companyClipper.clipper
    if (!clipper) {
      return [new ApplicationError('não foi possível carregar a clipadora')]
    }

    let fileExtension = ''
    if (input.file.mime in FileExtensionsValues) {
      fileExtension = FileExtensionsValues[input.file.mime]
    } else {
      return [new InvalidInputError('file is not accepted')]
    }

    const id: string = this.idGenerator.deterministic()
    const fileName = `${clipper.name}_${id}.${fileExtension}`.toLowerCase()

    const upload = {
      id,
      fileName,
      companyID: input.companyID,
      container: Keys.BucketSpreadsheet,
      originalFileName: input.file.originalName,
      clipperName: clipper.name,
      mime: input.file.mime,
      size: input.file.size,
      status: UploadStatus.UPLOADED,
      createdAt: new Date(),
    } as Upload

    const [insertError] = await this.uploadDAO.save(ctx, upload)
    if (insertError) return [parseErrorType(insertError)]
    return [undefined, [upload, clipper.id, clipper.dataSource.id]]
  }

  private async addToStorage(
    ctx: Context,
    upload: Upload,
    fileContent: Buffer,
    mime: string,
    size: number,
  ): PromisedResult<void> {
    const storageAddInput = {
      container: Keys.BucketSpreadsheet,
      companyID: upload.companyID,
      fileID: upload.id,
      fileName: upload.fileName,
      fileContent,
      mime,
      size,
    } as StgAddInput

    return this.storageProvider.add(ctx, storageAddInput)
  }
}
