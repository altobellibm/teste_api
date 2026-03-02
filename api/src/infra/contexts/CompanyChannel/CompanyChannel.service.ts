import { Context, Paginator } from '@/domain'
import { ChannelDAO, CompanyChannel, CompanyChannelDAO } from '@/domain/Channel'

import {
  CreateCompanyChannelInput,
  CreateCompanyChannelUseCase,
} from '@/logic/company'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import { Errors } from '@shared/errors'
import {
  CompanyChannelResponse,
  CreateCompanyChannelRequest,
  emptyPage,
  Paged,
} from '@shared/models'

import { CompanyDAO } from '@/domain/Company'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

@Injectable()
export class CompanyChannelService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyRepository: CompanyDAO,
    @Inject(InjectionKeys.ChannelDAO)
    private readonly channelRepository: ChannelDAO,
    @Inject(InjectionKeys.CompanyChannelDAO)
    private readonly companyChannelRepository: CompanyChannelDAO,
  ) {}

  async listAll(
    ctx: Context,
    companyID: string,
    paginator: Paginator<CompanyChannel>,
  ): Promise<Paged<CompanyChannelResponse>> {
    const companyResult = await this.companyRepository.find(ctx, companyID)
    if (companyResult.isErrored) {
      this.logger.error(
        ctx,
        'ocorreu um erro ao listar a empresa',
        companyResult,
      )
      throw new InternalServerErrorException()
    }
    if (!companyResult.hasValue) {
      throw new NotFoundException()
    }
    const [error, listedCompanyChannels] =
      await this.companyChannelRepository.fetchMany(
        ctx,
        { companyInternalID: companyResult.value.internalID },
        paginator,
      )
    if (error) {
      this.logger.error(
        ctx,
        'ocorreu um erro ao listar os canais da empresa',
        error,
      )
      throw new InternalServerErrorException(
        'ocorreu um erro ao listar os canais da empresa',
      )
    }
    const [total, companyChannels] = listedCompanyChannels
    if (!companyChannels?.length) return emptyPage<CompanyChannel>()
    return {
      total,
      elements: companyChannels.map(
        (item: CompanyChannel): CompanyChannelResponse => {
          const { id, nick, url } = item
          return {
            id,
            nick,
            url,
          }
        },
      ),
      pages: Math.ceil(total / paginator.limit),
    } as Paged<CompanyChannelResponse>
  }

  async create(
    ctx: Context,
    companyID: string,
    channelID: string,
    request: CreateCompanyChannelRequest,
  ): Promise<CompanyChannelResponse> {
    const useCase = new CreateCompanyChannelUseCase({
      idGenerator: this.idGenerator,
      companyDAO: this.companyRepository,
      channelDAO: this.channelRepository,
      companyChannelDAO: this.companyChannelRepository,
    })
    const result = await useCase.execute(ctx, {
      ...request,
      companyID: companyID,
      channelID: channelID,
    } as CreateCompanyChannelInput)
    if (result.isErrored) {
      if (Errors.match(InvalidInputError, result.errorType))
        throw new BadRequestException(result.errorMessage)
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao tentar adicionar o veículo',
      )
    }
    const companyChannel = result.value
    return {
      ...request,
      id: companyChannel.id,
    } as CompanyChannelResponse
  }

  async delete(ctx: Context, id: string): Promise<void> {
    const result = await this.companyChannelRepository.delete(ctx, id)
    if (result.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao excluir o veículo',
      )
  }
}
