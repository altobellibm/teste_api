import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import {
  CompanyClipperResponse,
  CreateCompanyClipperRequest,
  Paged,
  UpdateCompanyClipperRequest,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, Paginator, ResourceNotFoundError } from '@/domain'
import { ClipperDAO } from '@/domain/Clipper'
import { CompanyDAO } from '@/domain/Company'
import { CompanyClipper, CompanyClipperDAO } from '@/domain/CompanyClipper'
import { PublisherDAO } from '@/domain/Publisher'
import { Str } from '@/domain/shared'
import { Logger } from '@/domain/shared/Logger'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { CreateCompanyClipperUseCase } from '@/logic/companyClipper/CreateCompanyClipper.usecase'
import { UpdateCompanyClipperUseCase } from '@/logic/companyClipper/UpdateCompanyClipper.usecase'
import { IDGenerator } from '@/logic/shared'
import { Errors } from '@shared/errors'

@Injectable()
export class CompanyClippersService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.CompanyClipperDAO)
    private readonly companyClipperDAO: CompanyClipperDAO,
    @Inject(InjectionKeys.PublisherDAO)
    private readonly publisherDAO: PublisherDAO,
    @Inject(InjectionKeys.ClipperDAO)
    private readonly clipperDAO: ClipperDAO,
  ) {}

  async createCompanyClipper(
    ctx: Context,
    companyID: string,
    clipperID: string,
    request: CreateCompanyClipperRequest,
  ): Promise<void> {
    const useCase = new CreateCompanyClipperUseCase(
      this.idGenerator,
      this.companyDAO,
      this.companyClipperDAO,
      this.publisherDAO,
      this.clipperDAO,
    )
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          clipperID,
          ...request,
        })
        if (error) {
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async listCompanyClippers(
    ctx: Context,
    companyID: string,
    paginator: Paginator<CompanyClipper>,
  ): Promise<Paged<CompanyClipperResponse>> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to list clippers for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [error, paginatedClippers] = await this.companyClipperDAO.fetchMany(
      ctx,
      { companyID },
      {
        limit: paginator.limit,
        offset: paginator.offset,
        order: paginator.order,
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `failed to search clippers for company ${companyID}`,
      )
      throw new InternalServerErrorException()
    }

    const [total, clippers] = paginatedClippers
    const elements = clippers.map(
      (element: CompanyClipper): CompanyClipperResponse => {
        return {
          id: element.id,
          clipperName: element.clipper.name,
          dataSourceName: element.clipper.dataSource.name,
          acronym: element.acronym,
          urlFix: element.url,
          apiKey: Str.from(element.apiKey).masked,
          monitorAssociatedThemes: element.brandMonitoringOnly,
        }
      },
    )
    return {
      total,
      elements,
      pages: Math.ceil(total / paginator.limit),
    }
  }

  async updateCompanyClipper(
    ctx: Context,
    companyID: string,
    companyClipperID: string,
    input: UpdateCompanyClipperRequest,
  ): Promise<void> {
    const useCase = new UpdateCompanyClipperUseCase({
      companyClipperDAO: this.companyClipperDAO,
      logger: this.logger,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          companyClipperID,
          ...input,
        })
        if (error) {
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async deleteCompanyClipper(
    ctx: Context,
    companyID: string,
    companyClipperID: string,
  ): Promise<void> {
    const [fetchCompanyClipperError] = await this.companyClipperDAO.fetchOne(
      ctx,
      {
        companyID,
        id: companyClipperID,
      },
    )
    if (fetchCompanyClipperError) {
      this.logger.error(
        ctx,
        `failed to fetch company clipper [company: '${companyID}, id: ${companyClipperID}]'`,
        fetchCompanyClipperError,
      )
      if (Errors.matchError(fetchCompanyClipperError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [deleteError] = await this.companyClipperDAO.delete(ctx, {
      companyID,
      id: companyClipperID,
    })
    if (deleteError) throw new InternalServerErrorException()
  }
}
