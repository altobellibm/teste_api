import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  CreatePublisherRequest,
  Paged,
  PublisherResponse,
  SearchResponse,
  UpdatePublisherRequest,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, Filter, Paginator, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { Publisher, PublisherDAO } from '@/domain/Publisher'
import { Logger } from '@/domain/shared/Logger'
import { CreatePublisherUseCase } from '@/logic/CreatePublisher.usecase'
import { IDGenerator } from '@/logic/shared'
import { UpdatePublisherUseCase } from '@/logic/UpdatePublisher.usecase'

export type SearchInput = {
  companyID: string
  name: string
  paginator: Paginator<Publisher>
  onlyActive?: boolean
}

@Injectable()
export class PublisherService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.PublisherDAO)
    private readonly publisherDAO: PublisherDAO,
  ) {}

  async createPublisher(
    ctx: Context,
    companyID: string,
    request: CreatePublisherRequest,
  ): Promise<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to find company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const useCase = new CreatePublisherUseCase(
      this.idGenerator,
      this.publisherDAO,
    )
    const [error] = await useCase.execute(ctx, {
      companyInternalID: company.internalID,
      name: request.name,
      weight: request.weight,
      minFollowers: request.minFollowers,
      maxFollowers: request.maxFollowers,
    })
    if (error) throw new InternalServerErrorException()
  }

  async invokeWizard(ctx: Context, companyID: string): Promise<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        'ocorreu um erro ao carregar a empresa',
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [error, existingPublishers] = await this.publisherDAO.fetchMany(ctx, {
      companyInternalID: company.internalID,
    })
    if (error) throw new InternalServerErrorException()
    const [total] = existingPublishers
    if (total) {
      const [syncError] = await this.publisherDAO.synchronize(
        ctx,
        company.internalID,
      )
      if (syncError) throw new InternalServerErrorException()
    } else {
      const [wizardError] = await this.publisherDAO.wizard(
        ctx,
        company.internalID,
      )
      if (wizardError) throw new InternalServerErrorException()
    }
  }

  async listPublishers(
    ctx: Context,
    { companyID, name, paginator, onlyActive = true }: SearchInput,
  ): Promise<Paged<PublisherResponse>> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(ctx, `failed to get company ${companyID}`, companyError)
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const filter: Filter<Publisher> = {
      companyInternalID: company.internalID,
    }

    if (onlyActive) {
      filter.endDate = { IsNull: 'true' }
    }

    if (name?.length) {
      filter.type = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedPublishers] = await this.publisherDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: paginator.offset,
        order: { ...paginator.order, type: 'ASC' },
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `failed to list publishers for company ${companyID}`,
      )
      throw new InternalServerErrorException()
    }

    const [total, publishers] = paginatedPublishers
    const elements = publishers.map(
      (element: Publisher): PublisherResponse => ({
        id: element.id,
        name: element.type,
        weight: element.weight,
        minFollowers: element.minFollowers,
        maxFollowers: element.maxFollowers,
        isActive: !element.endDate,
      }),
    )
    return {
      total,
      elements,
      pages: Math.ceil(total / paginator.limit),
    }
  }

  async searchPublishers(
    ctx: Context,
    input: SearchInput,
  ): Promise<SearchResponse[]> {
    const { companyID, name, paginator } = input
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to search publishers for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const filter: Filter<Publisher> = {
      companyInternalID: company.internalID,
    }
    if (name.length) {
      filter.type = {
        Like: `%${name}%`,
      }
    }
    const [error, paginatedElements] = await this.publisherDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: { ...paginator.order, type: 'ASC' },
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `failed to search publishers for company ${companyID}`,
      )
      throw new InternalServerErrorException(
        `Ocorreu um erro desconhecido ao listar os publicadores da empresa ${companyID}`,
      )
    }

    const [, elements] = paginatedElements
    const response = elements.map(
      (element: Publisher): SearchResponse => ({
        text: element.type,
        value: element.internalID,
      }),
    )
    return response
  }

  async updatePublisher(
    ctx: Context,
    companyID: string,
    publisherID: string,
    request: UpdatePublisherRequest,
  ): Promise<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to find company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [publisherError, publisher] = await this.publisherDAO.fetchOne(ctx, {
      id: publisherID,
      companyInternalID: company.internalID,
    })
    if (publisherError) {
      this.logger.error(
        ctx,
        `failed to find publisher ${publisherID}`,
        publisherError,
      )
      if (Errors.matchError(publisherError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    if (publisher.type === 'DEFAULT') {
      this.logger.error(
        ctx,
        'Cannot update DEFAULT publisher',
        'PublisherService.updatePublisher',
      )
      throw new BadRequestException('Cannot update DEFAULT publisher')
    }

    const useCase = new UpdatePublisherUseCase(
      this.companyDAO,
      this.publisherDAO,
    )

    const [error] = await useCase.execute(ctx, {
      companyID,
      publisherID,
      ...request,
    })

    if (error) {
      this.logger.error(
        ctx,
        `failed to update publisher: '${publisherID}'`,
        error,
      )

      if (error instanceof ResourceNotFoundError) {
        throw new NotFoundException(error.message)
      }

      throw new InternalServerErrorException()
    }
  }

  async togglePublisher(
    ctx: Context,
    companyID: string,
    publisherID: string,
    isActive: boolean,
  ): Promise<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to find company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [publisherError, publisher] = await this.publisherDAO.fetchOne(ctx, {
      id: publisherID,
      companyInternalID: company.internalID,
    })
    if (publisherError) {
      this.logger.error(
        ctx,
        `failed to find publisher ${publisherID}`,
        publisherError,
      )
      if (Errors.matchError(publisherError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    if (publisher.type === 'DEFAULT') {
      this.logger.error(
        ctx,
        'Cannot toggle DEFAULT publisher',
        'PublisherService.togglePublisher',
      )
      throw new BadRequestException('Cannot deactivate DEFAULT publisher')
    }

    const [toggleError] = await this.publisherDAO.toggle(
      ctx,
      publisherID,
      company.internalID,
      isActive,
    )
    if (toggleError) {
      this.logger.error(
        ctx,
        `failed to toggle publisher ${publisherID}`,
        toggleError,
      )
      throw new InternalServerErrorException()
    }
  }

  async deletePublisher(
    ctx: Context,
    companyID: string,
    publisherID: string,
  ): Promise<void> {
    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (fetchCompanyError) {
      this.logger.error(
        ctx,
        `failed to fetch company '${companyID}'`,
        fetchCompanyError,
      )
      throw new InternalServerErrorException()
    }
    const [deleteError] = await this.publisherDAO.delete(ctx, {
      companyInternalID: company.internalID,
      id: publisherID,
    })
    if (deleteError) {
      this.logger.error(
        ctx,
        `failed to delete publisher '${publisherID}'`,
        deleteError,
      )
      throw new InternalServerErrorException()
    }
  }
}
