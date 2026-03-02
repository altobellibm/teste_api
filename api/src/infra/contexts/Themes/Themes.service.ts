import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  CreateThemeRequest,
  Paged,
  SearchResponse,
  ThemeResponse,
  UpdateThemeRequest,
} from '@shared/models'

import { CreateThemeUseCase } from '@/logic'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import { Context, Filter, Paginator, ResourceNotFoundError } from '@/domain'
import { BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { ConstraintDAO } from '@/domain/Constraint'
import { Logger } from '@/domain/shared/Logger'
import { Theme, ThemeDAO } from '@/domain/Theme'
import { ThemeGroupDAO } from '@/domain/ThemeGroup'
import { InjectionKeys } from '@/infra/modules'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { UpdateThemeUseCase } from '@/logic/theme/UpdateTheme.usecase'

export type SearchInput = {
  companyID: string
  name: string
  brandIDs: string[]
  themeGroupInternalIDs: number[]
  fathersOnly: boolean
  paginator: Paginator<Theme>
}

@Injectable()
export class ThemesService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.BrandDAO)
    private readonly brandDAO: BrandDAO,
    @Inject(InjectionKeys.ThemeGroupDAO)
    private readonly themeGroupDAO: ThemeGroupDAO,
    @Inject(InjectionKeys.ThemeDAO)
    private readonly themeDAO: ThemeDAO,
    @Inject(InjectionKeys.ConstraintDAO)
    private readonly constraintDAO: ConstraintDAO,
  ) {}

  async create(ctx: Context, request: CreateThemeRequest): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateThemeUseCase({
          idGenerator: this.idGenerator,
          companyDAO: this.companyDAO,
          brandDAO: this.brandDAO,
          themeGroupDAO: this.themeGroupDAO,
          themeDAO: this.themeDAO,
        })
        const [error] = await useCase.execute(txCtx, {
          companyID: request.companyID,
          brandIDs: request.brandIDs,
          themeGroupInternalID: request.themeGroupInternalID,
          value: request.value,
          terms: request.terms,
          isStrictDeterministic: request.isStrictDeterministic,
          detectionPremises: request.detectionPremises,
          nonDetectionPremises: request.nonDetectionPremises,
        })

        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new ConflictException(error.message)
          }
          throw new InternalServerErrorException(
            'Ocorreu um erro desconhecido ao tentar cadastrar o tema',
          )
        }
      },
    )
  }

  async list(
    ctx: Context,
    paginator: Paginator<Theme>,
    companyID: string,
    brandIDs?: string[],
    themeGroupIDs?: number[],
    isActive?: boolean,
  ): Promise<Paged<ThemeResponse>> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to list themes for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const filter: Filter<Theme> = {
      companyInternalID: company.internalID,
    }

    const [brandError, paginatedBrands] = await this.brandDAO.fetchMany(ctx, {
      id: { In: brandIDs },
    })
    if (brandError) {
      this.logger.error(
        ctx,
        `failed to search themes for company ${companyID}`,
        brandError,
      )
      throw new InternalServerErrorException()
    }
    const [, brands] = paginatedBrands
    const validBrandIDs = brands.map((b) => b.internalID)

    if (brandIDs?.length) {
      filter.brandInternalID = {
        In: validBrandIDs,
      }
    }
    if (themeGroupIDs?.length) {
      filter.themeGroupInternalID = {
        In: themeGroupIDs,
      }
    }

    const now = new Date()

    if (isActive === true) {
      filter.endDate = {
        IsNull: 'true',
        MoreThan: now,
      }
    }

    const [error, listedThemes] = await this.themeDAO.fetchMany(ctx, filter, {
      ...paginator,
      order: {
        endDate: 'DESC',
        value: 'ASC',
      },
    })
    if (error) {
      this.logger.error(ctx, 'ocorreu um erro ao listar os temas', error)
      throw new InternalServerErrorException(
        `ocorreu um erro desconhecido ao listar os temas da empresa ${companyID}`,
      )
    }
    const [total, themes] = listedThemes

    const activeThemes = themes
      .filter(
        (theme) =>
          theme.endDate === null ||
          (theme.endDate && new Date(theme.endDate) > now),
      )
      .sort((a, b) => a.value.localeCompare(b.value))

    const inactiveThemes = themes
      .filter((theme) => theme.endDate && new Date(theme.endDate) <= now)
      .sort((a, b) => a.value.localeCompare(b.value))

    const sortedThemes: Theme[] = [...activeThemes, ...inactiveThemes]

    const elements: ThemeResponse[] = sortedThemes.map(
      (theme: Theme): ThemeResponse => ({
        id: theme.id,
        internalID: theme.internalID,
        value: theme.value,
        terms: theme.terms,
        isStrictDeterministic: theme.isStrictDeterministic,
        detectionPremises: theme.detectionPremises,
        nonDetectionPremises: theme.nonDetectionPremises,
        groupName: theme.group?.name ?? '',
        brandName: theme.brand?.name ?? '',
        brandLogo: theme.brand?.systemLogoID ?? '',
        isActive:
          theme.endDate === null || (theme.endDate && theme.endDate > now),
      }),
    )
    return {
      total,
      elements,
      pages: Math.ceil(total / paginator.limit),
    } as Paged<ThemeResponse>
  }

  async searchThemes(
    ctx: Context,
    input: SearchInput,
  ): Promise<SearchResponse[]> {
    const {
      companyID,
      name,
      brandIDs,
      themeGroupInternalIDs,
      fathersOnly,
      paginator,
    } = input
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to search themes for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const filter: Filter<Theme> = {
      companyInternalID: company.internalID,
    }
    const [brandError, paginatedBrands] = await this.brandDAO.fetchMany(ctx, {
      id: { In: brandIDs },
    })
    if (brandError) {
      this.logger.error(
        ctx,
        `failed to search themes for company ${companyID}`,
        brandError,
      )
      throw new InternalServerErrorException()
    }
    const [, brands] = paginatedBrands
    const validBrandIDs = brands.map((b) => b.internalID)
    if (brandIDs.length) filter.brandInternalID = { In: validBrandIDs }
    if (themeGroupInternalIDs.length)
      filter.themeGroupInternalID = { In: themeGroupInternalIDs }
    if (fathersOnly) {
      filter.fatherInternalID = {
        IsNull: 'true',
      }
    }
    if (name.length) {
      filter.value = {
        Like: `%${name}%`,
      }
    }
    const [error, paginatedElements] = await this.themeDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: {
          value: 'ASC',
        },
      },
    )

    if (error) {
      this.logger.error(ctx, `failed to search themes for company ${companyID}`)
      throw new InternalServerErrorException(
        `Ocorreu um erro desconhecido ao listar os temas da empresa ${companyID}`,
      )
    }

    const [, elements] = paginatedElements

    const now = new Date()

    const activeThemes = elements
      .filter(
        (theme) =>
          theme.endDate === null ||
          (theme.endDate && new Date(theme.endDate) > now),
      )
      .sort((a, b) => a.value.localeCompare(b.value))

    const inactiveThemes = elements
      .filter((theme) => theme.endDate && new Date(theme.endDate) <= now)
      .sort((a, b) => a.value.localeCompare(b.value))

    const sortedElements = [...activeThemes, ...inactiveThemes]

    const seenIDs = new Set<number>()
    const uniqueThemes: Theme[] = []

    for (const theme of sortedElements) {
      if (!seenIDs.has(theme.internalID)) {
        seenIDs.add(theme.internalID)
        uniqueThemes.push(theme)
      }
    }

    const response = uniqueThemes.map(
      (element: Theme): SearchResponse => ({
        text: element.value,
        value: element.internalID,
      }),
    )

    return response
  }

  async updateTheme(
    ctx: Context,
    themeID: string,
    request: UpdateThemeRequest,
  ): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new UpdateThemeUseCase({
          idGenerator: this.idGenerator,
          companyDAO: this.companyDAO,
          brandDAO: this.brandDAO,
          themeGroupDAO: this.themeGroupDAO,
          themeDAO: this.themeDAO,
        })
        const [error] = await useCase.execute(txCtx, {
          themeID,
          brandIDs: request.brandIDs,
          themeGroupInternalID: request.themeGroupInternalID,
          value: request.value,
          isActive: request.isActive,
          terms: request.terms,
          isStrictDeterministic: request.isStrictDeterministic,
          detectionPremises: request.detectionPremises,
          nonDetectionPremises: request.nonDetectionPremises,
        })

        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException(
            'Ocorreu um erro desconhecido ao tentar editar o tema',
          )
        }
      },
    )
  }

  async delete(ctx: Context, id: string): Promise<void> {
    const themeResult = await this.themeDAO.find(ctx, id)
    if (themeResult.isErrored)
      throw new InternalServerErrorException('Ocorreu um erro ao buscar o tema')
    if (!themeResult.hasValue)
      throw new NotFoundException('Tema não encontrado')
    const result = await this.themeDAO.delete(ctx, id)
    if (result.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao excluir o tema',
      )
  }
}
