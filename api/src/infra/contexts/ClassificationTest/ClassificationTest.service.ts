import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { DataSource } from 'typeorm'

import { InjectionKeys } from '@/infra/modules'
import { runInTransaction } from '@/infra/modules/sql'

import {
  Context,
  EventsProducerProvider,
  Keys,
  PromisedResult,
  ResourceNotFoundError,
  StgGetUrlInput,
  StorageProvider,
} from '@/domain'
import {
  ClassificationTestDAO,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'
import { CompanyDAO } from '@/domain/Company'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { Logger } from '@/domain/shared/Logger'
import { CreateClassificationTestUseCase } from '@/logic/classificationTest/CreateClassificationTest.usecase'
import { GetClassificationTestsUseCase } from '@/logic/classificationTest/GetClassificationTests.usecase'
import { ProcessQueueMessagesUseCase } from '@/logic/classificationTest/ProcessQueueMessages.usecase'
import { IDGenerator } from '@/logic/shared'

import { MentionDAO, createMentionPaginator } from '@/domain/Mentions'
import { dateToString } from '@/infra/utils'
import { Errors } from '@shared/errors'
import {
  CheckClassificationTestViabilityRequest,
  CheckClassificationTestViabilityResponse,
  ClassificationTestResponse,
  CreateClassificationTestRequest,
  DATA_SOURCE_ID_MAP,
  DATA_SOURCE_NAME_MAP,
} from '@shared/models'

@Injectable()
export class ClassificationTestService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.HealthCheckDAO)
    private readonly healthCheckDAO: HealthCheckDAO,
    @Inject(InjectionKeys.ClassificationTestDAO)
    private readonly classificationTestDAO: ClassificationTestDAO,
    @Inject(InjectionKeys.EventBrokerProvider)
    private readonly eventsBrokerProvider: EventsProducerProvider,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
    @Inject(InjectionKeys.MentionDAO)
    private readonly mentionDAO: MentionDAO,
  ) {}

  async checkViability(
    ctx: Context,
    request: CheckClassificationTestViabilityRequest,
  ): PromisedResult<CheckClassificationTestViabilityResponse> {
    try {
      const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
        id: request.companyID,
      })

      if (companyError) {
        this.logger.error(
          ctx,
          'Erro ao buscar empresa para verificar viabilidade',
          companyError,
        )
        if (Errors.matchError(companyError, ResourceNotFoundError)) {
          return [new Error('Empresa não encontrada')]
        }
        return [new Error('Erro interno do servidor')]
      }

      const startDate = new Date(request.startDate)
      const endDate = new Date(request.endDate)

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return [new Error('Formato de data inválido')]
      }

      const sourceInternalIDs = request.dataSources.map(
        (ds) => DATA_SOURCE_ID_MAP[ds],
      )

      const filter = {
        companyID: company.id,
        sourceInternalID: { In: sourceInternalIDs },
        date: {
          Between: [startDate, endDate],
        },
      }

      const paginator = createMentionPaginator(0, 1)
      const [mentionError, mentionResult] = await this.mentionDAO.fetchMany(
        ctx,
        filter as any,
        paginator,
      )

      if (mentionError) {
        this.logger.error(
          ctx,
          'Erro ao verificar menções para viabilidade',
          mentionError,
        )
        return [new Error('Erro ao verificar dados disponíveis')]
      }

      const [totalCount] = mentionResult
      const viable = totalCount > 0

      const response: CheckClassificationTestViabilityResponse = {
        viable,
        totalCount,
        message:
          viable ? undefined : (
            'Não há dados disponíveis para o período e filtros selecionados'
          ),
      }

      return [undefined, response]
    } catch (error) {
      this.logger.error(
        ctx,
        'Erro inesperado ao verificar viabilidade',
        error as Error,
      )
      return [error as Error]
    }
  }

  async create(
    ctx: Context,
    request: CreateClassificationTestRequest,
  ): PromisedResult<ClassificationTestResponse> {
    const useCase = new CreateClassificationTestUseCase({
      idGenerator: this.idGenerator,
      companyDAO: this.companyDAO,
      healthCheckDAO: this.healthCheckDAO,
      classificationTestDAO: this.classificationTestDAO,
      brokerProvider: this.eventsBrokerProvider,
    })

    return runInTransaction(
      ctx,
      this.dataSource,
      async (txCtx: Context): PromisedResult<ClassificationTestResponse> => {
        const startDate = new Date(request.startDate)
        const endDate = new Date(request.endDate)

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          this.logger.error(
            txCtx,
            `Invalid date format: startDate=${request.startDate}, endDate=${request.endDate}`,
          )
          return [new Error('Invalid date format')]
        }

        const createdTests: ClassificationTestResponse[] = []

        for (const dataSource of request.dataSource) {
          const [error, test] = await useCase.execute(txCtx, {
            companyID: request.companyID,
            dataSource,
            startDate,
            endDate,
            stages: request.stages,
          })

          if (error) {
            this.logger.error(
              txCtx,
              `ocorreu um erro ao criar teste de classificação para ${dataSource}`,
              error,
            )
            continue
          }

          const response: ClassificationTestResponse = {
            id: test.id,
            companyID: request.companyID,
            status: test.status,
            dataSource: DATA_SOURCE_NAME_MAP[test.dataSourceID] as any,
            startDate: dateToString(test.startDate),
            endDate: dateToString(test.endDate),
            stages: test.stages,
            errorMessage: test.errorMessage,
            resultFilePath: test.resultFilePath,
            createdAt: test.createdAt.toISOString(),
            updatedAt: test.createdAt.toISOString(),
            completedAt: test.completedAt?.toISOString(),
          }

          createdTests.push(response)
        }

        if (createdTests.length === 0) {
          return [new Error('Não foi possível criar nenhum teste')]
        }

        return [undefined, createdTests[0]]
      },
    )
  }

  async getByCompanyID(
    ctx: Context,
    companyID: string,
  ): Promise<ClassificationTestResponse[]> {
    const useCase = new GetClassificationTestsUseCase({
      companyDAO: this.companyDAO,
      classificationTestDAO: this.classificationTestDAO,
    })

    const [error, tests] = await useCase.execute(ctx, { companyID })
    if (error) {
      this.logger.error(ctx, 'erro ao carregar testes de classificação', error)

      if (Errors.matchError(error, ResourceNotFoundError)) {
        throw new NotFoundException('empresa não existente')
      }

      throw new InternalServerErrorException(
        'ocorreu um erro ao listar os testes de classificação',
      )
    }

    return tests.map((test) => ({
      id: test.id,
      companyID: companyID,
      status: test.status,
      dataSource: DATA_SOURCE_NAME_MAP[test.dataSourceID] as any,
      startDate: dateToString(test.startDate),
      endDate: dateToString(test.endDate),
      stages: test.stages,
      errorMessage: test.errorMessage,
      resultFilePath: test.resultFilePath,
      createdAt: test.createdAt.toISOString(),
      updatedAt: test.createdAt.toISOString(),
      completedAt: test.completedAt?.toISOString(),
    }))
  }

  async getByCompanyIDWithQueueSync(
    ctx: Context,
    companyID: string,
  ): Promise<ClassificationTestResponse[]> {
    await this.syncQueue(ctx)
    return this.getByCompanyID(ctx, companyID)
  }

  async syncQueueAndReturnTests(
    ctx: Context,
    companyID: string,
  ): Promise<{ tests: ClassificationTestResponse[]; updated: number }> {
    this.logger.info(ctx, 'Iniciando sincronização da fila e retorno de testes')
    const updated = await this.syncQueue(ctx)
    const tests = await this.getByCompanyID(ctx, companyID)
    this.logger.info(
      ctx,
      `Sincronização concluída. Mensagens processadas: ${updated}, Testes retornados: ${tests.length}`,
    )
    return { tests, updated }
  }

  async syncQueue(ctx: Context): Promise<number> {
    this.logger.info(ctx, 'Iniciando sincronização da fila de testes')

    const useCase = new ProcessQueueMessagesUseCase(
      this.classificationTestDAO,
      this.eventsBrokerProvider,
    )

    const [error, processedCount] = await useCase.execute(ctx)
    if (error) {
      this.logger.error(ctx, 'erro ao sincronizar fila de testes', error)
      return 0
    }

    this.logger.info(
      ctx,
      `Sincronização concluída. Mensagens processadas: ${processedCount}`,
    )

    if (processedCount > 0) {
      this.logger.info(
        ctx,
        `Processadas ${processedCount} mensagens da fila de testes`,
      )
    } else {
      this.logger.info(
        ctx,
        'Nenhuma mensagem encontrada para processar na fila',
      )
    }

    return processedCount
  }

  async updateTestStatus(
    ctx: Context,
    request: {
      testID: string
      status: string
      errorMessage?: string
      resultFilePath?: string
    },
  ): Promise<void> {
    let status: ClassificationTestStatus
    switch (request.status.toUpperCase()) {
      case 'PROCESSING':
        status = ClassificationTestStatus.PROCESSING
        break
      case 'FINISHED':
        status = ClassificationTestStatus.FINISHED
        break
      case 'ERROR':
        status = ClassificationTestStatus.ERROR
        break
      default:
        throw new BadRequestException(`Status inválido: ${request.status}`)
    }

    const [error] = await this.classificationTestDAO.updateStatus(
      ctx,
      request.testID,
      status,
      request.errorMessage,
      request.resultFilePath,
    )

    if (error) {
      this.logger.error(ctx, 'erro ao atualizar status do teste', error)
      throw new InternalServerErrorException(
        'erro ao atualizar status do teste',
      )
    }
  }

  async getResultDownloadUrl(ctx: Context, testId: string): Promise<string> {
    const [error, test] = await this.classificationTestDAO.fetchOne(ctx, testId)

    if (error) {
      this.logger.error(ctx, 'erro ao buscar teste de classificação', error)

      if (Errors.matchError(error, ResourceNotFoundError)) {
        throw new NotFoundException('teste não encontrado')
      }

      throw new InternalServerErrorException('erro interno do servidor')
    }

    if (
      test.status !== ClassificationTestStatus.FINISHED ||
      !test.resultFilePath
    ) {
      throw new BadRequestException('resultado ainda não disponível')
    }

    const s3Key = test.resultFilePath.replace(/^s3:\/\/[^\/]+\//, '')

    const storageGetInput: StgGetUrlInput = {
      container: Keys.ClassificationTestBucketName,
      key: s3Key,
      expires: Keys.QueueClassificationTestUpdatedExpiresInSeconds,
    }

    const [storageError, url] = await this.storageProvider.getURL(
      ctx,
      storageGetInput,
    )

    if (storageError) {
      this.logger.error(ctx, 'erro ao gerar URL do resultado', storageError)
      throw new InternalServerErrorException('erro ao gerar URL de download')
    }

    if (!url) {
      throw new NotFoundException('arquivo de resultado não encontrado')
    }

    return url
  }
}
