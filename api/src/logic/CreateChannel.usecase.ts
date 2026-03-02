import {
  BaseModel,
  Context,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { Channel, ChannelDAO } from '@/domain/Channel'
import { CompanyDAO } from '@/domain/Company'

import { CreateFileInput } from './CreateFileInput.usecase'
import { IDGenerator, InvalidInputError } from './shared'
import { VehicleDAO } from '@/domain/Vehicle'
import { checkImageDimensions } from './utils/check-image-dimension'

export interface CreateChannelInput {
  companyID: string
  name: string
  mediaLink: string
  weight: number
  vehicle: string
  tier?: string
  price?: number
  country?: string
  region?: string
  state?: string
  thumbnail: CreateFileInput
  circledLogo: CreateFileInput
}

export class CreateChannelUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly channelDAO: ChannelDAO
  private readonly blobDAO: BlobDAO
  private readonly vehicleDAO: VehicleDAO
  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    channelDAO: ChannelDAO
    blobDAO: BlobDAO
    vehicleDAO: VehicleDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.channelDAO = constructor.channelDAO
    this.blobDAO = constructor.blobDAO
    this.vehicleDAO = constructor.vehicleDAO
  }

  async execute(ctx: Context, input: CreateChannelInput): PromisedResult<void> {
    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (fetchCompanyError) return [fetchCompanyError]

    const id = this.generateID(input)
    const [fetchChannelError, existingChannel] = await this.channelDAO.fetchOne(
      ctx,
      { name: input.name, companyInternalID: company.internalID },
    )
    if (fetchChannelError) {
      if (!Errors.matchError(fetchChannelError, ResourceNotFoundError)) {
        return [fetchChannelError]
      }
    }
    if (existingChannel) return [new InvalidInputError('Canal já cadastrado!')]

    const [fetchVehicleError, paginatedVehicles] =
      await this.vehicleDAO.fetchMany(ctx, {
        id: input.vehicle,
      })

    if (fetchVehicleError) return [fetchVehicleError]

    const [, vehicles] = paginatedVehicles

    const [thumbnailValidationError] = await checkImageDimensions(
      input.thumbnail.content,
      203,
      50,
    )
    if (thumbnailValidationError) return [thumbnailValidationError]

    const [circledLogoValidationError] = await checkImageDimensions(
      input.circledLogo.content,
      40,
      40,
    )
    if (circledLogoValidationError) return [circledLogoValidationError]

    const thumbnail: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.thumbnail.content),
      mime: input.thumbnail.mime,
    }
    const [saveThumbnailError] = await this.blobDAO.save(ctx, thumbnail)
    if (saveThumbnailError) return [saveThumbnailError]

    const roundedLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.circledLogo.content),
      mime: input.circledLogo.mime,
    }
    const [saveRoundedLogoError] = await this.blobDAO.save(ctx, roundedLogo)
    if (saveRoundedLogoError) return [saveRoundedLogoError]

    const channelBaseModel = {
      id,
      companyInternalID: company.internalID,
      name: input.name,
      mediaLink: input.mediaLink,
      weight: input.weight,
      vehicle: vehicles[0].name,
      tier: input.tier,
      price: input.price,
      country: input.country,
      region: input.region,
      state: input.state,
      thumbnailID: thumbnail.id,
      roundedLogoID: roundedLogo.id,
    } as BaseModel<Channel>

    const [saveError, channel] = await this.channelDAO.save(
      ctx,
      channelBaseModel,
    )
    if (saveError) return [saveError]
    return [undefined, channel]
  }

  private generateID(input: CreateChannelInput): string {
    const fields: any[] = [input.companyID, input.name, input.weight]
    if (input.mediaLink) fields.push(input.mediaLink)
    if (input.vehicle) fields.push(input.vehicle)
    if (input.region) fields.push(input.region)
    if (input.state) fields.push(input.state)
    if (input.country) fields.push(input.country)
    if (input.tier) fields.push(input.tier)
    if (input.price) fields.push(input.price)
    return this.idGenerator.deterministic(...fields)
  }
}
