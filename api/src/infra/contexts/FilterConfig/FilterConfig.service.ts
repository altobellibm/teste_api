import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { FilterConfigResponse, Paged } from '@shared/models'

import { Context, Paginator, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  FilterConfig,
  FilterConfigDAO,
  FilterConfigType,
} from '@/domain/FilterConfig'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { IDGenerator } from '@/logic/shared'
import { Errors } from '@shared/errors'

import { CreateFilterConfigUseCase } from '@/logic/filterConfig/CreateFilterConfig.usecase'
import { ListFilterConfigsUseCase } from '@/logic/filterConfig/ListFilterConfigs.usecase'
import { UpdateFilterConfigUseCase } from '@/logic/filterConfig/UpdateFilterConfig.usecase'
import { DeleteFilterConfigUseCase } from '@/logic/filterConfig/DeleteFilterConfig.usecase'
import { GetFilterConfigUseCase } from '@/logic/filterConfig/GetFilterConfig.usecase'

export type ListInput = {
  userID: string
  companyID: string
  type?: FilterConfigType
  paginator: Paginator<FilterConfig>
}

export type CreateInput = {
  userID: string
  companyID: string
  name: string
  type: FilterConfigType
  parameters: Record<string, any>
}

export type UpdateInput = {
  name?: string
  parameters?: Record<string, any>
}

@Injectable()
export class FilterConfigService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.FilterConfigDAO)
    private readonly filterConfigDAO: FilterConfigDAO,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
  ) {}

  async listFilterConfigs(
    ctx: Context,
    input: ListInput,
  ): Promise<Paged<FilterConfigResponse>> {
    const useCase = new ListFilterConfigsUseCase({
      companyDAO: this.companyDAO,
      filterConfigDAO: this.filterConfigDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<Paged<FilterConfigResponse>> => {
        const [error, paginatedElements] = await useCase.execute(txCtx, input)

        if (error) {
          this.logger.error(
            ctx,
            `failed to list filter configs for user ${input.userID} and company ${input.companyID}`,
            error,
          )
          throw new InternalServerErrorException()
        }

        const [total, filterConfigs] = paginatedElements

        const elements = filterConfigs.map((config) => ({
          id: config.id,
          name: config.name,
          type: config.type,
          created: config.created,
          updated: config.updated,
          parameters: config.parameters,
        }))

        return {
          total,
          elements,
          pages: Math.ceil(total / input.paginator.limit),
        } as Paged<FilterConfigResponse>
      },
    )
  }

  async createFilterConfig(
    ctx: Context,
    input: CreateInput,
  ): Promise<FilterConfigResponse> {
    const useCase = new CreateFilterConfigUseCase({
      companyDAO: this.companyDAO,
      filterConfigDAO: this.filterConfigDAO,
      idGenerator: this.idGenerator,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<FilterConfigResponse> => {
        const [error, createdConfig] = await useCase.execute(txCtx, input)

        if (error) {
          this.logger.error(
            ctx,
            `failed to create filter config for user ${input.userID}`,
            error,
          )
          throw new BadRequestException(error.message)
        }

        return {
          id: createdConfig.id,
          name: createdConfig.name,
          type: createdConfig.type,
          created: createdConfig.created,
          updated: createdConfig.updated,
          parameters: createdConfig.parameters,
        }
      },
    )
  }

  async updateFilterConfig(
    ctx: Context,
    userID: string,
    companyID: string,
    configID: string,
    input: UpdateInput,
  ): Promise<FilterConfigResponse> {
    const useCase = new UpdateFilterConfigUseCase({
      companyDAO: this.companyDAO,
      filterConfigDAO: this.filterConfigDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<FilterConfigResponse> => {
        const [error, updatedConfig] = await useCase.execute(txCtx, {
          userID,
          companyID,
          configID,
          ...input,
        })

        if (error) {
          this.logger.error(
            ctx,
            `failed to update filter config ${configID}`,
            error,
          )
          throw new BadRequestException(error.message)
        }

        return {
          id: updatedConfig.id,
          name: updatedConfig.name,
          type: updatedConfig.type,
          created: updatedConfig.created,
          updated: updatedConfig.updated,
          parameters: updatedConfig.parameters,
        }
      },
    )
  }

  async deleteFilterConfig(
    ctx: Context,
    userID: string,
    companyID: string,
    configID: string,
  ): Promise<void> {
    const useCase = new DeleteFilterConfigUseCase({
      companyDAO: this.companyDAO,
      filterConfigDAO: this.filterConfigDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          userID,
          companyID,
          configID,
        })

        if (error) {
          this.logger.error(
            ctx,
            `failed to delete filter config ${configID}`,
            error,
          )
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async getFilterConfig(
    ctx: Context,
    userID: string,
    companyID: string,
    configID: string,
  ): Promise<FilterConfigResponse> {
    const useCase = new GetFilterConfigUseCase({
      companyDAO: this.companyDAO,
      filterConfigDAO: this.filterConfigDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<FilterConfigResponse> => {
        const [error, config] = await useCase.execute(txCtx, {
          userID,
          companyID,
          configID,
        })

        if (error) {
          this.logger.error(
            ctx,
            `failed to find filter config ${configID}`,
            error,
          )
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          throw new InternalServerErrorException()
        }

        return {
          id: config.id,
          name: config.name,
          type: config.type,
          created: config.created,
          updated: config.updated,
          parameters: config.parameters,
        }
      },
    )
  }
}
