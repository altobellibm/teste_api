import { Context, EventsProducerProvider, Keys, PromisedResult } from '@/domain'
import {
  ClassificationTest,
  ClassificationTestDAO,
  ClassificationTestDataSource,
  ClassificationTestStage,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'
import { CompanyDAO } from '@/domain/Company'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { DATA_SOURCE_ID_MAP } from '@shared/models'
import { ApplicationError, IDGenerator } from '../shared'

export type CreateClassificationTestInput = {
  companyID: string
  dataSource: ClassificationTestDataSource
  startDate: Date
  endDate: Date
  stages: ClassificationTestStage[]
}

type BrokerMessage = {
  testID: string
  companyID: string
  dataSource: ClassificationTestDataSource
  startDate: string
  endDate: string
  stages: ClassificationTestStage[]
  idEmpresa: string
  dataI: string
  dataF: string
}

export class CreateClassificationTestUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly healthCheckDAO: HealthCheckDAO
  private readonly classificationTestDAO: ClassificationTestDAO
  private readonly brokerProvider: EventsProducerProvider

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    healthCheckDAO: HealthCheckDAO
    classificationTestDAO: ClassificationTestDAO
    brokerProvider: EventsProducerProvider
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.healthCheckDAO = constructor.healthCheckDAO
    this.classificationTestDAO = constructor.classificationTestDAO
    this.brokerProvider = constructor.brokerProvider
  }

  async execute(
    ctx: Context,
    input: CreateClassificationTestInput,
  ): PromisedResult<ClassificationTest> {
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

    const dataSourceID = DATA_SOURCE_ID_MAP[input.dataSource]
    if (!dataSourceID) {
      return [new ApplicationError(`Invalid data source: ${input.dataSource}`)]
    }

    const id = this.idGenerator.deterministic()
    const test: ClassificationTest = {
      id,
      companyInternalID: company.internalID,
      status: ClassificationTestStatus.PENDING,
      dataSourceID,
      startDate: input.startDate,
      endDate: input.endDate,
      stages: input.stages,
      createdAt: new Date(),
    }

    const [saveError, savedTest] = await this.classificationTestDAO.save(
      ctx,
      test,
    )
    if (saveError) return [saveError]

    const startDateFormatted = input.startDate.toLocaleDateString('pt-BR')
    const endDateFormatted = input.endDate.toLocaleDateString('pt-BR')

    const message: BrokerMessage = {
      testID: savedTest.id,
      companyID: input.companyID,
      dataSource: input.dataSource,
      startDate: input.startDate.toISOString().split('T')[0],
      endDate: input.endDate.toISOString().split('T')[0],
      stages: input.stages,
      idEmpresa: company.internalID.toString(),
      dataI: startDateFormatted,
      dataF: endDateFormatted,
    }

    const [brokerError] = await this.brokerProvider.send<BrokerMessage>(
      ctx,
      Keys.QueueClassificationTestUploaded,
      message,
    )

    if (brokerError) {
      const [updateError] = await this.classificationTestDAO.updateStatus(
        ctx,
        savedTest.id,
        ClassificationTestStatus.ERROR,
        `Falha ao enviar para fila: ${brokerError.message}`,
      )

      if (updateError) {
        console.error('Failed to update test status to ERROR:', updateError)
      }

      return [
        new ApplicationError(
          `Falha ao enviar teste para processamento: ${brokerError.message}`,
        ),
      ]
    }

    const [updateError] = await this.classificationTestDAO.updateStatus(
      ctx,
      savedTest.id,
      ClassificationTestStatus.PROCESSING,
    )

    if (updateError) {
      console.error('Failed to update test status to PROCESSING:', updateError)
    }
    const updatedTest = {
      ...savedTest,
      status: ClassificationTestStatus.PROCESSING,
    }
    return [undefined, updatedTest]
  }
}
