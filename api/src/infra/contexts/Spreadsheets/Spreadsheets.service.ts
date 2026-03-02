import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { emptyPage, Paged, UploadResponse } from '@shared/models'

import { InjectionKeys } from '@/infra/modules'
import { TransactionalExecutor } from '@/infra/modules/sql'

import { IDGenerator, InvalidInputError } from '@/logic/shared'
import { UploadSpreadsheetUseCase } from '@/logic/spreadsheets'

import {
  Context,
  EventsProducerProvider,
  Paginator,
  ResourceNotFoundError,
  StorageProvider,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { Upload, UploadDAO } from '@/domain/Upload'

import { CompanyClipperDAO } from '@/domain/CompanyClipper'
import { Errors } from '@shared/errors'
import { UploadStatusFromModel } from './Spreadsheets.utils'
import { ExportSpreadsheetLogsUseCase } from '@/logic/spreadsheets/ExportSpreadsheetLogs.usecase'
import { LogDAO } from '@/domain/Log'
import { Logger } from '@/domain/shared/Logger'

@Injectable()
export class SpreadsheetsService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyRepository: CompanyDAO,
    @Inject(InjectionKeys.HealthCheckDAO)
    private readonly healthCheckDAO: HealthCheckDAO,
    @Inject(InjectionKeys.UploadDAO)
    private readonly uploadRepository: UploadDAO,
    @Inject(InjectionKeys.LogDAO)
    private readonly logDAO: LogDAO,
    @Inject(InjectionKeys.CompanyClipperDAO)
    private readonly companyClipperDAO: CompanyClipperDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
    @Inject(InjectionKeys.EventBrokerProvider)
    private readonly eventBrokerProvider: EventsProducerProvider,
  ) {}

  async upload(
    ctx: Context,
    companyID: string,
    companyClipperID: string,
    file: Express.Multer.File,
  ): Promise<UploadResponse> {
    const useCase = new UploadSpreadsheetUseCase({
      idGenerator: this.idGenerator,
      companyDAO: this.companyRepository,
      healthCheckDAO: this.healthCheckDAO,
      uploadDAO: this.uploadRepository,
      companyClipperDAO: this.companyClipperDAO,
      storageProvider: this.storageProvider,
      brokerProvider: this.eventBrokerProvider,
    })
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<UploadResponse> => {
        const [error, upload] = await useCase.execute(txCtx, {
          companyID,
          companyClipperID,
          file: {
            content: file.buffer,
            mime: file.mimetype,
            originalName: file.originalname,
            size: file.size,
          },
        })

        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }

          throw new InternalServerErrorException(error.message)
        }

        return {
          id: upload.id,
          originalFileName: upload.originalFileName,
          status: UploadStatusFromModel[upload.status],
          metadata: upload.metadata,
        }
      },
    )
  }

  async listFiles(
    ctx: Context,
    companyID: string,
    paginator: Paginator<Upload>,
  ): Promise<Paged<UploadResponse>> {
    const [fetchCompanyError] = await this.companyRepository.fetchOne(ctx, {
      id: companyID,
    })
    if (fetchCompanyError) {
      if (Errors.matchError(fetchCompanyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [error, listedUploads] = await this.uploadRepository.fetchMany(
      ctx,
      { companyID },
      paginator,
    )

    if (error) throw new InternalServerErrorException()
    const [total, uploads] = listedUploads
    if (!total) {
      return emptyPage<UploadResponse>()
    }
    return {
      total,
      elements: uploads.map(
        (upload: Upload): UploadResponse => ({
          id: upload.id,
          originalFileName: upload.originalFileName,
          status: UploadStatusFromModel[upload.status],
          metadata: upload.metadata,
          createdAt: upload.createdAt,
          taskId: upload.taskId,
          executionTime: upload.executionTime,
        }),
      ),
      pages: Math.ceil(total / paginator.limit),
    } as Paged<UploadResponse>
  }

  async exportLogs(ctx: Context, uploadID: string): Promise<string> {
    const useCase = new ExportSpreadsheetLogsUseCase({
      uploadDAO: this.uploadRepository,
      storageProvider: this.storageProvider,
      idGenerator: this.idGenerator,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<string> => {
        const [error, url] = await useCase.execute(txCtx, uploadID)

        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException(error.message)
        }

        return url
      },
    )
  }

  async batchDeleteSpreadsheets(
    ctx: Context,
    companyId: string,
    uploadIds: string[],
  ) {
    const [companyError, company] = await this.companyRepository.fetchOne(ctx, {
      id: companyId,
    })

    if (companyError) {
      this.logger.error(
        ctx,
        `failed to fetch company ${companyId}`,
        companyError,
      )

      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }

      throw new InternalServerErrorException()
    }

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [deleteLogError] = await this.logDAO.deleteMany(
          txCtx,
          company.id,
          uploadIds,
        )

        if (deleteLogError) {
          this.logger.error(
            txCtx,
            `failed to batch delete logs`,
            deleteLogError,
          )
          throw new InternalServerErrorException(
            'Erro ao excluir logs em lote.',
          )
        }

        const [deleteUploadError] = await this.uploadRepository.deleteMany(
          txCtx,
          company.id,
          uploadIds,
        )

        if (deleteUploadError) {
          this.logger.error(
            txCtx,
            `failed to batch delete uploads`,
            deleteUploadError,
          )
          throw new InternalServerErrorException(
            'Erro ao excluir planilhas em lote.',
          )
        }
      },
    )
  }
}
