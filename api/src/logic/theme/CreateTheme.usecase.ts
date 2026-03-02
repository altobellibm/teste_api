import { BaseModel, Context, emptyResult, PromisedResult } from '@/domain'
import { Brand, BrandDAO } from '@/domain/Brand'
import { Company, CompanyDAO } from '@/domain/Company'
import { Theme, ThemeDAO } from '@/domain/Theme'

import { ThemeGroup, ThemeGroupDAO } from '@/domain/ThemeGroup'
import { IDGenerator, InvalidInputError } from '../shared'

export interface CreateThemeInput {
  companyID: string
  value: string
  brandIDs: string[]
  themeGroupInternalID: number
  terms?: string
  isStrictDeterministic?: boolean
  detectionPremises?: string
  nonDetectionPremises?: string
}

export class CreateThemeUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly brandDAO: BrandDAO
  private readonly themeGroupDAO: ThemeGroupDAO
  private readonly themeDAO: ThemeDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    brandDAO: BrandDAO
    themeGroupDAO: ThemeGroupDAO
    themeDAO: ThemeDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.brandDAO = constructor.brandDAO
    this.themeGroupDAO = constructor.themeGroupDAO
    this.themeDAO = constructor.themeDAO
  }

  async execute(ctx: Context, input: CreateThemeInput): PromisedResult<void> {
    const [fetchCompanyError, company] = await this.fetchCompany(
      ctx,
      input.companyID,
    )
    if (fetchCompanyError) return [fetchCompanyError]

    const [fetchThemeGroupError, themeGroup] = await this.fetchThemeGroup(
      ctx,
      input.themeGroupInternalID,
    )
    if (fetchThemeGroupError) return [fetchThemeGroupError]

    const [checkNameError] = await this.checkUniqueThemeName(
      ctx,
      company.internalID,
      input.value,
    )
    if (checkNameError) return [checkNameError]

    const startDate = new Date()

    for (const brandID of input.brandIDs) {
      const [fetchBrandError, brand] = await this.fetchBrand(ctx, brandID)
      if (fetchBrandError) return [fetchBrandError]

      const id = this.idGenerator.deterministic(
        input.companyID,
        brandID,
        input.themeGroupInternalID,
        input.value,
        startDate,
      )

      const baseModel = {
        id,
        value: input.value,
        terms: input.terms,
        isStrictDeterministic: input.isStrictDeterministic || false,
        detectionPremises: input.detectionPremises,
        nonDetectionPremises: input.nonDetectionPremises,
        companyInternalID: company.internalID,
        brandInternalID: brand.internalID,
        themeGroupInternalID: input.themeGroupInternalID,
        startDate,
        brand,
        group: themeGroup,
      } as BaseModel<Theme>

      const [saveError] = await this.themeDAO.save(ctx, baseModel)
      if (saveError) return [saveError]
    }

    return emptyResult
  }

  private async fetchCompany(
    ctx: Context,
    companyID: string,
  ): PromisedResult<Company> {
    const [error, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (error) return [error]
    return [undefined, company]
  }

  private async fetchBrand(
    ctx: Context,
    brandID: string,
  ): PromisedResult<Brand> {
    const [error, brand] = await this.brandDAO.fetchOne(ctx, {
      id: brandID,
    })
    if (error) return [error]
    return [undefined, brand]
  }

  private async fetchThemeGroup(
    ctx: Context,
    themeGroupInternalID: number,
  ): PromisedResult<ThemeGroup> {
    const [error, themeGroup] = await this.themeGroupDAO.fetchOne(ctx, {
      internalID: themeGroupInternalID,
    })
    if (error) return [error]
    return [undefined, themeGroup]
  }

  private async checkUniqueThemeName(
    ctx: Context,
    companyInternalID: number,
    themeName: string,
  ): PromisedResult<void> {
    const [error, paginated] = await this.themeDAO.fetchMany(
      ctx,
      {
        companyInternalID,
        value: themeName,
      },
      { limit: 1, offset: 0 },
    )
    if (error) return [error]
    const [total] = paginated
    if (total > 0) {
      return [
        new InvalidInputError(
          `Já existe um tema com o nome "${themeName}" cadastrado para esta empresa`,
        ),
      ]
    }
    return [undefined, undefined]
  }
}
