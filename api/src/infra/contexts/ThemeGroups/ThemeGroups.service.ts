import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@/domain'
import {
  CreateThemeGroupRequest,
  Paged,
  SearchResponse,
  ThemeGroupResponse,
} from '@shared/models'

import { CreateThemeGroupUseCase } from '@/logic'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import { Context, Filter, Paginator, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { Logger } from '@/domain/shared/Logger'
import { ThemeGroup, ThemeGroupDAO } from '@/domain/ThemeGroup'
import { ThemeDAO } from '@/domain/Theme'
import { InjectionKeys } from '@/infra/modules'

export type SearchInput = {
  companyID: string
  name: string
  paginator: Paginator<ThemeGroup>
}

@Injectable()
export class ThemeGroupsService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.ThemeGroupDAO)
    private readonly themeGroupDAO: ThemeGroupDAO,
    @Inject(InjectionKeys.ThemeDAO)
    private readonly themeDAO: ThemeDAO,
  ) {}

  async createThemeGroup(
    ctx: Context,
    request: CreateThemeGroupRequest,
  ): Promise<void> {
    const useCase = new CreateThemeGroupUseCase({
      idGenerator: this.idGenerator,
      companyDAO: this.companyDAO,
      themeGroupDAO: this.themeGroupDAO,
    })
    const [error] = await useCase.execute(ctx, {
      ...request,
    })
    if (error) {
      if (
        Errors.matchError(error, InvalidInputError) ||
        Errors.matchError(error, ResourceNotFoundError)
      ) {
        throw new BadRequestException()
      }
      throw new InternalServerErrorException()
    }
  }

  async list(
    ctx: Context,
    companyID: string,
    paginator: Paginator<ThemeGroup>,
    showOnlyActive: boolean = true,
  ): Promise<Paged<ThemeGroupResponse>> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to list theme groups for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const filter: any = { companyInternalID: company.internalID }
    if (showOnlyActive) {
      filter.endDate = { IsNull: true }
    }

    const [error, paginatedThemeGroups] = await this.themeGroupDAO.fetchMany(
      ctx,
      filter,
      paginator,
    )
    if (error) {
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao listar os grupos de empresa!',
      )
    }

    const [total, themeGroups] = paginatedThemeGroups

    const elements: ThemeGroupResponse[] = themeGroups.map(
      (themeGroup: ThemeGroup): ThemeGroupResponse => ({
        companyID: companyID,
        id: themeGroup.id,
        name: themeGroup.name,
        weight: themeGroup.weight,
        isActive: !themeGroup.endDate,
      }),
    )
    return {
      elements,
      total,
      pages: Math.ceil(total / paginator.limit),
    } as Paged<ThemeGroupResponse>
  }

  async search(ctx: Context, input: SearchInput): Promise<SearchResponse[]> {
    const { companyID, name, paginator } = input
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
        throw new NotFoundException('Empresa não existe')
      }
      throw new InternalServerErrorException(
        'ocorreu um erro ao buscar a empresa',
      )
    }

    const filter: Filter<ThemeGroup> = {
      companyInternalID: company.internalID,
    }

    if (input.name?.trim().length) {
      filter.name = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedElements] = await this.themeGroupDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: {
          ...paginator.order,
          name: 'ASC',
        },
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar os grupos temáticos da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        'erro inesperado ao buscar os grupos temáticos',
      )
    }

    const [, elements] = paginatedElements

    return elements.map(
      (element: ThemeGroup): SearchResponse => ({
        text: element.name,
        value: element.internalID,
      }),
    )
  }

  async delete(ctx: Context, id: string): Promise<void> {
    const themeGroupResult = await this.themeGroupDAO.find(ctx, id)
    if (themeGroupResult.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao buscar o grupo tema',
      )
    if (!themeGroupResult.hasValue)
      throw new NotFoundException('Grupo Tema não encontrado')
    const result = await this.themeGroupDAO.delete(ctx, id)
    if (result.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao excluir o tema',
      )
  }

  async toggle(ctx: Context, id: string, isActive: boolean): Promise<void> {
    const themeGroupResult = await this.themeGroupDAO.find(ctx, id)
    if (themeGroupResult.isErrored) {
      throw new InternalServerErrorException(
        'Ocorreu um erro ao buscar o grupo tema',
      )
    }
    if (!themeGroupResult.hasValue) {
      throw new NotFoundException('Grupo Tema não encontrado')
    }

    const themeGroup = themeGroupResult.value

    const [toggleError] = await this.themeGroupDAO.toggle(ctx, id, isActive)
    if (toggleError) {
      this.logger.error(ctx, `failed to toggle theme group ${id}`, toggleError)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao alterar o status do grupo tema',
      )
    }

    if (!isActive) {
      const [fetchError, paginatedThemes] = await this.themeDAO.fetchMany(ctx, {
        themeGroupInternalID: themeGroup.internalID,
        companyInternalID: themeGroup.companyInternalID,
      })

      if (fetchError) {
        this.logger.error(
          ctx,
          `failed to fetch themes for theme group ${id}`,
          fetchError,
        )
        throw new InternalServerErrorException(
          'Ocorreu um erro ao buscar temas do grupo',
        )
      }

      const [, themes] = paginatedThemes

      for (const theme of themes) {
        if (!theme.endDate) {
          const [updateError] = await this.themeDAO.update(ctx, {
            themeID: theme.id,
            isActive: false,
          })

          if (updateError) {
            this.logger.error(
              ctx,
              `failed to deactivate theme ${theme.id}`,
              updateError,
            )
          }
        }
      }
    }
  }
}
