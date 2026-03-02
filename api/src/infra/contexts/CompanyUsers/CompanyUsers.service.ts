import { Context } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { CompanyUsersDAO } from '@/domain/CompanyUsers'
import { Errors, KeyValue, ResourceNotFoundError } from '@/domain/shared'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { CreateCompanyUsersUseCase } from '@/logic/CreateCompanyUsers.usecase'
import { IDGenerator } from '@/logic/shared'
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'
import {
  CompanyUsersRequest,
  CompanyUsersResponse,
  emptyPage,
  Paged,
  SearchResponse,
} from '@shared/models'

@Injectable()
export class CompanyUsersService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyUsersDAO)
    private readonly companyUsersDAO: CompanyUsersDAO,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGeneratorDAO: IDGenerator,
  ) {}

  async create(ctx: Context, request: CompanyUsersRequest): Promise<void> {
    return this.transactionalExecutor.exec<void>(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateCompanyUsersUseCase(
          this.companyUsersDAO,
          this.companyDAO,
          this.idGeneratorDAO,
        )
        const [error] = await useCase.execute(txCtx, {
          companyIDs: request.companyIDs,
          userID: request.userID,
        })
        if (error) {
          this.logger.error(txCtx, 'failed to link company and user', error)
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new BadRequestException()
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async list(ctx: Context): Promise<Paged<CompanyUsersResponse>> {
    const [error, paginatedStaff] = await this.companyUsersDAO.fetchAll(
      ctx,
      ctx.session.userID,
      {
        limit: 100,
        offset: 0,
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao listar view company users`,
        error,
      )
      throw new InternalServerErrorException(
        'Ocorreu um erro ao listar as marcas',
      )
    }

    const [total, staffs] = paginatedStaff
    if (!total) return emptyPage<CompanyUsersResponse>()
    const companyIds = staffs.map(
      (staff: CompanyUsersResponse) => staff.companyID,
    )
    const [companyError, paginatedCompanies] = await this.companyDAO.fetchMany(
      ctx,
      { id: { In: companyIds } },
    )
    if (companyError) {
      this.logger.error(ctx, 'ocorreu um erro ao listar company', companyError)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao listar as marcas',
      )
    }
    const [, companies] = paginatedCompanies
    const companyMap = new Map(
      companies.map((company) => [company.id, company.systemLogoID]),
    )
    const updatedStaffs = staffs.map((staff: CompanyUsersResponse) => {
      const systemLogoID = companyMap.get(staff.companyID)
      return {
        ...staff,
        systemLogoID: systemLogoID,
      }
    })

    return {
      total,
      pages: Math.ceil(total / 100),
      elements: updatedStaffs.map((updatedStaffs: CompanyUsersResponse) => ({
        ...updatedStaffs,
      })),
    }
  }

  async delete(ctx: Context, userID: string, companyID: string): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await this.companyUsersDAO.fetch(txCtx, {
          userID,
          companyID,
        })
        if (error) throw new InternalServerErrorException()
        const [deleteError] = await this.companyUsersDAO.delete(
          txCtx,
          userID,
          companyID,
        )
        if (deleteError) throw new InternalServerErrorException()
      },
    )
  }

  async handleCompanyByStaff(ctx: Context): Promise<SearchResponse[]> {
    const [error, companies] = await this.companyUsersDAO.fetchCompanies(
      ctx,
      ctx.session.userID,
    )
    if (error) throw new InternalServerErrorException()
    if (!companies.length) return []
    return companies.map(
      (company: KeyValue<string>): SearchResponse => ({
        text: company.value,
        value: company.key,
      }),
    )
  }
}
