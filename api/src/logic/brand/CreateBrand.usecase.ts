import {
  BaseModel,
  Context,
  Errors,
  ResourceNotFoundError,
  PromisedResult,
} from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { Brand, BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'

import { CreateFileInput } from '../CreateFileInput.usecase'
import { IDGenerator, InvalidInputError } from '../shared'
import { checkImageDimensions } from '../utils/check-image-dimension'

export type CreateBrandInput = {
  name: string
  companyID: string
  systemLogo: CreateFileInput
  reportLogo: CreateFileInput
}

export class CreateBrandUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly brandDAO: BrandDAO
  private readonly blobDAO: BlobDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    brandDAO: BrandDAO
    blobDAO: BlobDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.brandDAO = constructor.brandDAO
    this.blobDAO = constructor.blobDAO
  }

  async execute(
    ctx: Context,
    input: CreateBrandInput,
  ): PromisedResult<BaseModel<Brand>> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const id = this.idGenerator.deterministic([
      input.companyID,
      input.name,
      input.systemLogo.mime,
      input.reportLogo.mime,
    ])

    const [findBrandError, existingBrand] = await this.brandDAO.fetchOne(ctx, {
      id,
    })
    if (findBrandError) {
      if (!Errors.matchError(findBrandError, ResourceNotFoundError)) {
        return [findBrandError]
      }
    }
    if (existingBrand) return [new InvalidInputError('Marca já cadastrada')]

    const [validationError] = await checkImageDimensions(
      input.systemLogo.content,
      417,
      128,
    )
    if (validationError) return [validationError]

    const [validationErrorr] = await checkImageDimensions(
      input.reportLogo.content,
      417,
      128,
    )
    if (validationErrorr) return [validationErrorr]

    const systemLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.systemLogo.content),
      mime: input.systemLogo.mime,
    }
    const [saveSystemLogoError] = await this.blobDAO.save(ctx, systemLogo)
    if (saveSystemLogoError) return [saveSystemLogoError]

    const reportLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.reportLogo.content),
      mime: input.reportLogo.mime,
    }
    const [saveReportLogoError] = await this.blobDAO.save(ctx, reportLogo)
    if (saveReportLogoError) return [saveReportLogoError]

    const brandBaseModel: BaseModel<Brand> = {
      id,
      name: input.name,
      companyInternalID: company.internalID,
      systemLogoID: systemLogo.id,
      reportLogoID: reportLogo.id,
    }

    const [error] = await this.brandDAO.save(ctx, brandBaseModel)
    if (error) return [error]
    return [undefined, brandBaseModel]
  }
}
