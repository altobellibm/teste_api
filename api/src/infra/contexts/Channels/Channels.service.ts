import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  ChannelResponse,
  CreateChannelRequest,
  Paged,
  SearchResponse,
  UpdateChannelRequest,
} from '@shared/models'

import { TransactionalExecutor } from '@/infra/modules/sql'

import {
  CreateChannelInput,
  CreateChannelUseCase,
} from '@/logic/CreateChannel.usecase'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import {
  Context,
  Filter,
  InvalidImageError,
  Paginator,
  ResourceNotFoundError,
} from '@/domain'
import { BlobDAO } from '@/domain/BlobContent'
import { Channel, ChannelDAO } from '@/domain/Channel'
import { CompanyDAO } from '@/domain/Company'
import { Logger } from '@/domain/shared/Logger'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { VehicleDAO } from '@/domain/Vehicle'
import { UpdateChannelUseCase } from '@/logic/UpdateChannel.usecase'

export type SearchInput = {
  companyID: string
  name: string
  onlyActive?: boolean
  paginator: Paginator<Channel>
}

@Injectable()
export class ChannelsService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.ChannelDAO)
    private readonly channelDAO: ChannelDAO,
    @Inject(InjectionKeys.BlobDAO)
    private readonly blobDAO: BlobDAO,
    @Inject(InjectionKeys.VehicleDAO)
    private readonly vehicleDAO: VehicleDAO,
  ) {}

  async listAllChannels(
    ctx: Context,
    { companyID, name, onlyActive = true, paginator }: SearchInput,
  ): Promise<Paged<ChannelResponse>> {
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
        'Ocorreu um erro ao buscar a empresa',
      )
    }

    const filter: Filter<Channel> = {
      companyInternalID: company.internalID,
    }

    if (onlyActive) {
      filter.endDate = { IsNull: 'true' }
    }

    if (name?.length) {
      filter.name = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedChannels] = await this.channelDAO.fetchMany(
      ctx,
      filter,
      paginator,
    )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao listar os canais da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        'erro inesperado ao listar os canais',
      )
    }

    const [total, channels] = paginatedChannels
    const elements = channels.map(
      (channel: Channel): ChannelResponse => ({
        id: channel.id,
        companyID: companyID,
        name: channel.name,
        mediaLink: channel.mediaLink,
        weight: channel.weight,
        vehicle: channel.vehicle,
        region: channel.region,
        state: channel.state,
        country: channel.country,
        tier: channel.tier,
        thumbnailID: channel.thumbnailID,
        circledLogoID: channel.roundedLogoID,
        basePricing: channel.price,
        isActive: !channel.endDate,
      }),
    )

    return {
      elements,
      total,
      pages: Math.ceil(total / paginator.limit),
    } as Paged<ChannelResponse>
  }

  async create(ctx: Context, request: CreateChannelRequest): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateChannelUseCase({
          idGenerator: this.idGenerator,
          companyDAO: this.companyDAO,
          channelDAO: this.channelDAO,
          blobDAO: this.blobDAO,
          vehicleDAO: this.vehicleDAO,
        })

        const input = {
          companyID: request.companyID,
          name: request.name,
          mediaLink: request.mediaLink,
          weight: request.weight,
          vehicle: request.vehicle,
          region: request.region,
          state: request.state,
          country: request.country,
          tier: request.tier,
          price: request.price,
          thumbnail: request.thumbnail,
          circledLogo: request.roundedLogo,
        } as CreateChannelInput

        const [error] = await useCase.execute(txCtx, input)
        if (error) {
          this.logger.error(ctx, 'failed to save channel', error)
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException()
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async update(
    ctx: Context,
    id: string,
    request: UpdateChannelRequest,
  ): Promise<ChannelResponse> {
    return this.transactionalExecutor.exec<ChannelResponse>(
      ctx,
      async (txCtx: Context): Promise<ChannelResponse> => {
        const useCase = new UpdateChannelUseCase(
          this.idGenerator,
          this.companyDAO,
          this.channelDAO,
          this.blobDAO,
          this.vehicleDAO,
        )

        const [error, updatedChannel] = await useCase.execute(txCtx, {
          id,
          ...request,
        })

        if (error) {
          this.logger.error(
            txCtx,
            `Falha ao atualizar canal com id: ${id}`,
            error,
          )
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException()
        }

        return {
          id: updatedChannel.id,
          name: updatedChannel.name,
          mediaLink: updatedChannel.mediaLink,
          weight: updatedChannel.weight,
          vehicle: updatedChannel.vehicle,
          region: updatedChannel.region,
          state: updatedChannel.state,
          country: updatedChannel.country,
          tier: updatedChannel.tier,
          basePricing: updatedChannel.price,
          thumbnailID: updatedChannel.thumbnailID,
          circledLogoID: updatedChannel.roundedLogoID,
        }
      },
    )
  }

  async invokeWizard(ctx: Context, companyID: string): Promise<void> {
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
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [error, existingChannels] = await this.channelDAO.fetchMany(ctx, {
      companyInternalID: company.internalID,
    })
    if (error) throw new InternalServerErrorException()
    const [total] = existingChannels
    if (total) {
      const [wizardError] = await this.channelDAO.synchronize(
        ctx,
        company.internalID,
      )
      if (wizardError) throw new InternalServerErrorException()
    } else {
      const [wizardError] = await this.channelDAO.wizard(
        ctx,
        company.internalID,
      )
      if (wizardError) throw new InternalServerErrorException()
    }
  }

  async searchChannels(
    ctx: Context,
    input: SearchInput,
  ): Promise<SearchResponse[]> {
    const { name, companyID } = input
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
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [error, paginatedElements] =
      await this.channelDAO.fetchManyAsKeyValues(ctx, company.internalID, name)
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar os canais da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        'erro inesperado ao buscar os canais',
      )
    }

    const [, elements] = paginatedElements

    return elements.map(
      (element: Channel): SearchResponse => ({
        text: element.name,
        value: element.internalID,
      }),
    )
  }

  async toggle(ctx: Context, id: string, isActive: boolean): Promise<void> {
    const channelResult = await this.channelDAO.find(ctx, id)
    if (channelResult.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao buscar o canal',
      )
    if (!channelResult.hasValue)
      throw new NotFoundException('Canal não encontrado')

    const channel = channelResult.value

    const [error, company] = await this.companyDAO.fetchOne(ctx, {
      internalID: channel.companyInternalID,
    })
    if (error) throw new BadRequestException('Empresa não encontrada')

    const [authError] = performDeepAuthorization(ctx, company.id)
    if (authError) throw new ForbiddenException()

    const [toggleError] = await this.channelDAO.toggle(
      ctx,
      id,
      channel.companyInternalID,
      isActive,
    )
    if (toggleError)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao alterar o status do canal',
      )
  }

  async delete(ctx: Context, id: string): Promise<void> {
    await this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const channelResult = await this.channelDAO.find(txCtx, id)
        if (channelResult.isErrored)
          throw new InternalServerErrorException(
            'Ocorreu um erro ao buscar o canal',
          )
        if (!channelResult.hasValue)
          throw new NotFoundException('Canal não encontrado')

        const [error, company] = await this.companyDAO.fetchOne(ctx, {
          internalID: channelResult.value.companyInternalID,
        })
        if (error) throw new BadRequestException()

        const [authError] = performDeepAuthorization(ctx, company.id)
        if (authError) throw new ForbiddenException()

        const result = await this.channelDAO.delete(txCtx, id)
        if (result.isErrored)
          throw new InternalServerErrorException(
            'Ocorreu um erro ao excluir o canal',
          )
        if (!channelResult.value.thumbnailID) return
        const [deleteLogoError] = await this.blobDAO.delete(
          txCtx,
          channelResult.value.thumbnailID,
        )
        if (deleteLogoError) throw new InternalServerErrorException()
      },
    )
  }
}
