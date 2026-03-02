import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { Brand, BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { CreateFileInput } from '../CreateFileInput.usecase'
import { IDGenerator, InvalidInputError } from '../shared'
import { checkImageDimensions } from '../utils/check-image-dimension'

export type UpdateBrandInput = {
  id: string
  companyID: string
  name?: string
  systemLogo?: CreateFileInput
  reportLogo?: CreateFileInput
}

export class UpdateBrandUseCase {
  private readonly blobDAO: BlobDAO
  private readonly brandDAO: BrandDAO
  private readonly companyDAO: CompanyDAO
  private readonly idGenerator: IDGenerator

  constructor(constructor: {
    blobDAO: BlobDAO
    brandDAO: BrandDAO
    companyDAO: CompanyDAO
    idGenerator: IDGenerator
  }) {
    this.blobDAO = constructor.blobDAO
    this.brandDAO = constructor.brandDAO
    this.companyDAO = constructor.companyDAO
    this.idGenerator = constructor.idGenerator
  }

  async execute(ctx: Context, input: UpdateBrandInput): PromisedResult<Brand> {
    const [brandError, brand] = await this.brandDAO.fetchOne(ctx, {
      id: input.id,
    })
    if (brandError) return [brandError]
    if (!brand) return [new ResourceNotFoundError('Marca não encontrada')]

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      internalID: brand.companyInternalID,
    })
    if (companyError) return [companyError]
    if (company.id !== input.companyID) {
      return [
        new InvalidInputError('A marca não pertence à empresa especificada'),
      ]
    }

    const updateData: Partial<Brand> = { id: input.id }
    let oldSystemLogoID: string | undefined
    let oldReportLogoID: string | undefined

    if (input.systemLogo) {
      const [validationError] = await checkImageDimensions(
        input.systemLogo.content,
        417,
        128,
      )
      if (validationError) return [validationError]

      const [processError, systemLogoID] = await this.processLogo(
        ctx,
        input.systemLogo,
      )
      if (processError) return [processError]
      oldSystemLogoID = brand.systemLogoID
      updateData.systemLogoID = systemLogoID
    }

    if (input.reportLogo) {
      const [validationError] = await checkImageDimensions(
        input.reportLogo.content,
        417,
        128,
      )
      if (validationError) return [validationError]

      const [processError, reportLogoID] = await this.processLogo(
        ctx,
        input.reportLogo,
      )
      if (processError) return [processError]
      oldReportLogoID = brand.reportLogoID
      updateData.reportLogoID = reportLogoID
    }

    if (input.name) {
      updateData.name = input.name
    }

    if (Object.keys(updateData).length <= 1) {
      return [new InvalidInputError('Nenhuma alteração detectada')]
    }

    if (
      company.systemLogoID === brand.systemLogoID &&
      company.reportLogoID === brand.reportLogoID
    ) {
      const [updateError] = await this.companyDAO.update(ctx, company.id, {
        systemLogoID: updateData.systemLogoID,
        reportLogoID: updateData.reportLogoID,
      })

      if (updateError) return [updateError]
    }

    const [updateError, updatedBrand] = await this.brandDAO.update(
      ctx,
      updateData,
    )
    if (updateError) return [updateError]

    if (oldSystemLogoID) {
      const [deleteError] = await this.blobDAO.delete(ctx, oldSystemLogoID)
      if (deleteError) return [deleteError]
    }

    if (oldReportLogoID) {
      const [deleteError] = await this.blobDAO.delete(ctx, oldReportLogoID)
      if (deleteError) return [deleteError]
    }

    return [undefined, updatedBrand]
  }

  private async processLogo(
    ctx: Context,
    logoInput: CreateFileInput,
  ): PromisedResult<string> {
    if (!logoInput.content.startsWith('data:image/')) {
      return [undefined, logoInput.content]
    }

    const newLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(logoInput.content),
      mime: logoInput.mime,
    }

    const [saveError] = await this.blobDAO.save(ctx, newLogo)
    if (saveError) return [saveError]

    return [undefined, newLogo.id]
  }
}
