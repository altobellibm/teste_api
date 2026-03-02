import { BaseModel, Context, PromisedResult } from '@/domain'
import { Brand, BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { Theme, ThemeDAO, UpdateThemeInput } from '@/domain/Theme'
import { ThemeGroup, ThemeGroupDAO } from '@/domain/ThemeGroup'
import { InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { IDGenerator, InvalidInputError } from '../shared'

export interface UseCaseInput {
  themeID: string
  brandIDs?: string[]
  isActive?: boolean
  themeGroupInternalID?: number
  value?: string
  terms?: string
  isStrictDeterministic?: boolean
  detectionPremises?: string
  nonDetectionPremises?: string
}

export class UpdateThemeUseCase {
  private readonly idGenerator: IDGenerator
  private readonly brandDAO: BrandDAO
  private readonly companyDAO: CompanyDAO
  private readonly themeDAO: ThemeDAO
  private readonly themeGroupDAO: ThemeGroupDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    brandDAO: BrandDAO
    companyDAO: CompanyDAO
    themeGroupDAO: ThemeGroupDAO
    themeDAO: ThemeDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.brandDAO = constructor.brandDAO
    this.companyDAO = constructor.companyDAO
    this.themeGroupDAO = constructor.themeGroupDAO
    this.themeDAO = constructor.themeDAO
  }

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<void> {
    const [fetchThemeError, currentTheme] = await this.themeDAO.fetchOne(
      ctx,
      input.themeID,
    )
    if (fetchThemeError) return [fetchThemeError]

    const updateInput: UseCaseInput = {
      themeID: input.themeID,
    }

    if (input.value && input.value !== currentTheme.value) {
      const [checkNameError] = await this.checkUniqueThemeName(
        ctx,
        currentTheme.companyInternalID,
        input.value,
        input.themeID,
      )
      if (checkNameError) return [checkNameError]
    }

    if (input.brandIDs) {
      for (const brandID of input.brandIDs) {
        const [fetchBrandError] = await this.fetchBrand(ctx, brandID)
        if (fetchBrandError) return [fetchBrandError]
      }
      updateInput.brandIDs = input.brandIDs
    }

    if (input.themeGroupInternalID) {
      const [fetchThemeGroupError] = await this.fetchThemeGroup(
        ctx,
        input.themeGroupInternalID,
      )
      if (fetchThemeGroupError) return [fetchThemeGroupError]
      updateInput.themeGroupInternalID = input.themeGroupInternalID
    }

    if (input.isActive !== undefined) {
      updateInput.isActive = input.isActive
    }

    if (input.value) {
      updateInput.value = input.value
    }

    if (input.terms !== undefined) {
      updateInput.terms = input.terms
    }

    if (input.isStrictDeterministic !== undefined) {
      updateInput.isStrictDeterministic = input.isStrictDeterministic
    }

    if (input.detectionPremises !== undefined) {
      updateInput.detectionPremises = input.detectionPremises
    }

    if (input.nonDetectionPremises !== undefined) {
      updateInput.nonDetectionPremises = input.nonDetectionPremises
    }

    await this.updateTheme(ctx, updateInput)
    return [undefined, undefined]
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

  private async updateTheme(
    ctx: Context,
    input: UpdateThemeInput,
  ): Promise<void> {
    if (input.isActive === false) {
      const themeResult = await this.themeDAO.find(ctx, input.themeID)
      if (themeResult.isErrored)
        throw new InternalServerErrorException(
          'Ocorreu um erro ao buscar o tema',
        )
      if (!themeResult.hasValue)
        throw new NotFoundException('Tema não encontrado')
      const result = await this.themeDAO.delete(ctx, input.themeID)
      if (result.isErrored)
        throw new InternalServerErrorException(
          'Ocorreu um erro ao desativar o tema',
        )
      return
    }

    const [fetchError, currentTheme] = await this.themeDAO.fetchOne(
      ctx,
      input.themeID,
    )
    if (fetchError) {
      throw new InternalServerErrorException('Erro ao buscar tema atual')
    }

    if (input.brandIDs && input.brandIDs.length > 0) {
      const [fetchManyError, paginated] = await this.themeDAO.fetchMany(
        ctx,
        {
          companyInternalID: currentTheme.companyInternalID,
          value: currentTheme.value,
        },
        { limit: 1000, offset: 0 },
      )
      if (fetchManyError) {
        throw new InternalServerErrorException(
          'Erro ao buscar temas existentes',
        )
      }

      const [, allThemes] = paginated

      const activeThemes = allThemes.filter((theme) => !theme.endDate)
      const inactiveThemes = allThemes.filter((theme) => theme.endDate)

      const activeBrandIDs = activeThemes
        .map((theme) => theme.brand?.id)
        .filter(Boolean) as string[]

      const newBrandIDs = input.brandIDs
      const brandsToDeactivate = activeBrandIDs.filter(
        (id) => !newBrandIDs.includes(id),
      )

      const brandsToKeep = newBrandIDs.filter((id) =>
        activeBrandIDs.includes(id),
      )

      const brandsToAdd = newBrandIDs.filter(
        (id) => !activeBrandIDs.includes(id),
      )

      for (const brandIDToDeactivate of brandsToDeactivate) {
        const themeToDelete = activeThemes.find(
          (t) => t.brand?.id === brandIDToDeactivate,
        )
        if (themeToDelete) {
          const deleteResult = await this.themeDAO.delete(ctx, themeToDelete.id)
          if (deleteResult.isErrored) {
            throw new InternalServerErrorException(
              'Erro ao remover tema de marca',
            )
          }
        }
      }

      const startDate = new Date()
      for (const brandIDToAdd of brandsToAdd) {
        const [fetchBrandError, brand] = await this.fetchBrand(
          ctx,
          brandIDToAdd,
        )
        if (fetchBrandError) {
          throw new InternalServerErrorException('Erro ao buscar marca')
        }

        const inactiveTheme = inactiveThemes.find(
          (t) => t.brand?.id === brandIDToAdd,
        )

        if (inactiveTheme) {
          const updateInput: UpdateThemeInput = {
            themeID: inactiveTheme.id,
            isActive: true,
          }

          if (input.value) updateInput.value = input.value
          if (input.terms !== undefined) updateInput.terms = input.terms
          if (input.isStrictDeterministic !== undefined)
            updateInput.isStrictDeterministic = input.isStrictDeterministic
          if (input.detectionPremises !== undefined)
            updateInput.detectionPremises = input.detectionPremises
          if (input.nonDetectionPremises !== undefined)
            updateInput.nonDetectionPremises = input.nonDetectionPremises
          if (input.themeGroupInternalID)
            updateInput.themeGroupInternalID = input.themeGroupInternalID

          const [updateError] = await this.themeDAO.update(ctx, updateInput)
          if (updateError) {
            throw new InternalServerErrorException(
              'Erro ao reativar tema existente',
            )
          }
        } else {
          const [fetchThemeGroupError, themeGroup] =
            input.themeGroupInternalID ?
              await this.fetchThemeGroup(ctx, input.themeGroupInternalID)
            : [undefined, currentTheme.group]

          if (fetchThemeGroupError) {
            throw new InternalServerErrorException(
              'Erro ao buscar grupo temático',
            )
          }

          const id = this.idGenerator.deterministic(
            `company-${currentTheme.companyInternalID}`,
            brandIDToAdd,
            input.themeGroupInternalID ?? currentTheme.themeGroupInternalID,
            input.value ?? currentTheme.value,
            startDate,
          )

          const baseModel = {
            id,
            value: input.value ?? currentTheme.value,
            terms: input.terms ?? currentTheme.terms,
            isStrictDeterministic:
              input.isStrictDeterministic ?? currentTheme.isStrictDeterministic,
            detectionPremises:
              input.detectionPremises ?? currentTheme.detectionPremises,
            nonDetectionPremises:
              input.nonDetectionPremises ?? currentTheme.nonDetectionPremises,
            companyInternalID: currentTheme.companyInternalID,
            brandInternalID: brand.internalID,
            themeGroupInternalID:
              input.themeGroupInternalID ?? currentTheme.themeGroupInternalID,
            startDate,
            brand,
            group: themeGroup,
          } as BaseModel<Theme>

          const [saveError] = await this.themeDAO.save(ctx, baseModel)
          if (saveError) {
            throw new InternalServerErrorException(
              'Erro ao criar tema para nova marca',
            )
          }
        }
      }

      for (const brandIDToKeep of brandsToKeep) {
        const themeToUpdate = activeThemes.find(
          (t) => t.brand?.id === brandIDToKeep,
        )
        if (themeToUpdate) {
          const updateInput: UpdateThemeInput = {
            themeID: themeToUpdate.id,
          }

          if (input.value) updateInput.value = input.value
          if (input.terms !== undefined) updateInput.terms = input.terms
          if (input.isStrictDeterministic !== undefined)
            updateInput.isStrictDeterministic = input.isStrictDeterministic
          if (input.detectionPremises !== undefined)
            updateInput.detectionPremises = input.detectionPremises
          if (input.nonDetectionPremises !== undefined)
            updateInput.nonDetectionPremises = input.nonDetectionPremises
          if (input.themeGroupInternalID)
            updateInput.themeGroupInternalID = input.themeGroupInternalID

          const [updateError] = await this.themeDAO.update(ctx, updateInput)
          if (updateError) {
            throw new InternalServerErrorException(
              'Erro ao atualizar tema existente',
            )
          }
        }
      }
    } else {
      const [error] = await this.themeDAO.update(ctx, { ...input })
      if (error) {
        throw new InternalServerErrorException(
          'Ocorreu um erro desconhecido ao tentar editar o tema',
        )
      }
    }
  }

  private async checkUniqueThemeName(
    ctx: Context,
    companyInternalID: number,
    themeName: string,
    excludeThemeID?: string,
  ): PromisedResult<void> {
    const [error, paginated] = await this.themeDAO.fetchMany(
      ctx,
      {
        companyInternalID,
        value: themeName,
      },
      { limit: 10, offset: 0 },
    )
    if (error) return [error]
    const [, themes] = paginated

    const existingThemes =
      excludeThemeID ?
        themes.filter((theme) => theme.id !== excludeThemeID)
      : themes

    if (existingThemes && existingThemes.length > 0) {
      return [
        new InvalidInputError(
          `Já existe um tema com o nome "${themeName}" cadastrado para esta empresa`,
        ),
      ]
    }
    return [undefined, undefined]
  }
}
