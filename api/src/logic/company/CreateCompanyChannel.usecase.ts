import { Context, Result } from '@/domain'
import { ChannelDAO, CompanyChannel, CompanyChannelDAO } from '@/domain/Channel'
import { CompanyDAO } from '@/domain/Company'

import { IDGenerator, InvalidInputError } from '../shared'

export interface CreateCompanyChannelInput {
  companyID: string
  channelID: string
  nick: string
  url: string
}

export class CreateCompanyChannelUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly channelDAO: ChannelDAO
  private readonly companyChannelDAO: CompanyChannelDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    channelDAO: ChannelDAO
    companyChannelDAO: CompanyChannelDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.channelDAO = constructor.channelDAO
    this.companyChannelDAO = constructor.companyChannelDAO
  }

  async execute(
    ctx: Context,
    input: CreateCompanyChannelInput,
  ): Promise<Result<CompanyChannel>> {
    const builtModel = await this.buildModel(ctx, input)
    if (builtModel.isErrored) return builtModel.fallthrough()
    return this.companyChannelDAO.save(ctx, builtModel.value)
  }

  private async buildModel(
    ctx: Context,
    input: CreateCompanyChannelInput,
  ): Promise<Result<CompanyChannel>> {
    const companyResult = await this.companyDAO.find(ctx, input.companyID)
    if (companyResult.isErrored) return companyResult.fallthrough()
    if (!companyResult.hasValue)
      return companyResult.fallthrough({
        type: InvalidInputError,
        message: `Empresa ${input.companyID} não encontrada!`,
      })

    const channelResult = await this.channelDAO.find(ctx, input.channelID)
    if (channelResult.isErrored) return channelResult.fallthrough()
    if (!channelResult.hasValue)
      return channelResult.fallthrough({
        type: InvalidInputError,
        message: `Canal ${input.channelID} não encontrado!`,
      })

    const id = this.idGenerator.deterministic(
      input.companyID,
      input.channelID,
      input.nick,
      input.url,
    )

    const existingModelResult = await this.companyChannelDAO.find(ctx, id)
    if (existingModelResult.isErrored) return existingModelResult.fallthrough()
    if (existingModelResult.hasValue)
      return existingModelResult.fallthrough({
        type: InvalidInputError,
        message: `Veículo já cadastrado!`,
      })
    return Result.from({
      id,
      companyInternalID: companyResult.value.internalID,
      channelInternalID: channelResult.value.internalID,
      nick: input.nick,
      url: input.url,
    })
  }
}
