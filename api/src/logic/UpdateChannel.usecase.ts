import { CompanyDAO } from '@/domain/Company'
import { CreateFileInput } from './CreateFileInput.usecase'
import { IDGenerator } from './shared'
import { Channel, ChannelDAO } from '@/domain/Channel'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { VehicleDAO } from '@/domain/Vehicle'
import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import { checkImageDimensions } from './utils/check-image-dimension'

export interface UpdateChannelInput {
  id: string
  companyID: string
  mediaLink?: string
  weight?: number
  vehicle?: string
  tier?: string
  price?: number
  country?: string
  region?: string
  state?: string
  thumbnail?: CreateFileInput
  roundedLogo?: CreateFileInput
}

type DirectUpdateFields = Pick<
  UpdateChannelInput,
  | 'mediaLink'
  | 'weight'
  | 'vehicle'
  | 'tier'
  | 'price'
  | 'country'
  | 'region'
  | 'state'
>

export class UpdateChannelUseCase {
  constructor(
    private readonly idGenerator: IDGenerator,
    private readonly companyDAO: CompanyDAO,
    private readonly channelDAO: ChannelDAO,
    private readonly blobDAO: BlobDAO,
    private readonly vehicleDAO: VehicleDAO,
  ) {}

  async execute(
    ctx: Context,
    input: UpdateChannelInput,
  ): PromisedResult<Channel> {
    const { id, companyID, ...updateableData } = input

    const [fetchChannelError, channel] = await this.channelDAO.fetchOne(ctx, {
      id,
    })
    if (fetchChannelError) return [fetchChannelError]
    if (!channel) return [new ResourceNotFoundError('Canal não encontrado')]

    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (fetchCompanyError) return [fetchCompanyError]
    if (!company) return [new ResourceNotFoundError('Empresa não encontrada')]

    if (input.vehicle) {
      const [fetchVehicleError, paginatedVehicles] =
        await this.vehicleDAO.fetchMany(ctx, {
          id: input.vehicle,
        })
      if (fetchVehicleError) return [fetchVehicleError]

      const [, vehicles] = paginatedVehicles
      if (!vehicles || vehicles.length === 0) {
        return [new ResourceNotFoundError('Veículo não encontrado')]
      }

      updateableData.vehicle = vehicles[0].name
    }

    const updateData: Partial<Channel> = { id: input.id }
    let oldThumbnailId: string | undefined
    let oldRoundedLogoId: string | undefined

    if (input.thumbnail) {
      const [validationError] = await checkImageDimensions(
        input.thumbnail.content,
        203,
        50,
      )
      if (validationError) return [validationError]

      const [processError, thumbnailId] = await this.processLogo(
        ctx,
        input.thumbnail,
      )
      if (processError) return [processError]
      oldThumbnailId = channel.thumbnailID
      updateData.thumbnailID = thumbnailId
    }

    if (input.roundedLogo) {
      const [validationError] = await checkImageDimensions(
        input.roundedLogo.content,
        40,
        40,
      )
      if (validationError) return [validationError]

      const [processError, roundedLogoId] = await this.processLogo(
        ctx,
        input.roundedLogo,
      )
      if (processError) return [processError]
      oldRoundedLogoId = channel.roundedLogoID
      updateData.roundedLogoID = roundedLogoId
    }

    delete updateableData.thumbnail
    delete updateableData.roundedLogo

    const directUpdates = Object.fromEntries(
      Object.entries(updateableData).filter(([, value]) => value != null),
    ) as Partial<DirectUpdateFields>

    Object.assign(updateData, directUpdates)

    const [updateError, updatedChannel] = await this.channelDAO.update(
      ctx,
      updateData,
    )
    if (updateError) return [updateError]

    if (oldThumbnailId) {
      const [deleteError] = await this.blobDAO.delete(ctx, oldThumbnailId)
      if (deleteError) return [deleteError]
    }

    if (oldRoundedLogoId) {
      const [deleteError] = await this.blobDAO.delete(ctx, oldRoundedLogoId)
      if (deleteError) return [deleteError]
    }

    return [undefined, updatedChannel]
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
