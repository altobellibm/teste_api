import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  CreateKeyMessageRequest,
  KeyMessageResponse,
  Paged,
  UpdateKeyMessageRulesRequest,
} from '@shared/models'

import { CreateKeyMessageUseCase } from '@/logic/keyMessage/CreateKeyMessage.usecase'
import { ToggleKeyMessageActiveUseCase } from '@/logic/keyMessage/ToggleKeyMessageActive.usecase'
import { InvalidInputError } from '@/logic/shared'

import { BaseModel, Context, Paginator, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { DataSourceDAO } from '@/domain/DataSource'
import { KeyMessage, KeyMessageDAO } from '@/domain/KeyMessage'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { UpdateKeyMessageUseCase } from '@/logic/keyMessage/UpdateKeyMessage.usecase'

@Injectable()
export class KeyMessagesService {
  constructor(
    private readonly transactionExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyRepository: CompanyDAO,
    @Inject(InjectionKeys.KeyMessageDAO)
    private readonly keyMessageRepository: KeyMessageDAO,
    @Inject(InjectionKeys.DataSourceDAO)
    private readonly dataSourceRepository: DataSourceDAO,
  ) {}

  async create(ctx: Context, request: CreateKeyMessageRequest): Promise<void> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateKeyMessageUseCase({
          companyDAO: this.companyRepository,
          keyMessageDAO: this.keyMessageRepository,
          dataSourceDAO: this.dataSourceRepository,
        })
        const [error] = await useCase.execute(txCtx, {
          companyID: request.companyID,
          message: request.message,
          premises: request.premises,
          exclusionPremisses: request.exclusionPremisses,
          dataSourceID: request.dataSourceID,
        })
        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async update(
    ctx: Context,
    companyID: string,
    originalMessage: string,
    request: UpdateKeyMessageRulesRequest,
  ): Promise<void> {
    return this.transactionExecutor.exec<void>(
      ctx,
      async (txCtx: Context): Promise<void> => {
        for (const dataSourceID of request.dataSourceIDs) {
          const useCase = new UpdateKeyMessageUseCase({
            keyMessageDAO: this.keyMessageRepository,
            companyDAO: this.companyRepository,
            dataSourceDAO: this.dataSourceRepository,
          })

          const [error] = await useCase.execute(txCtx, {
            companyID,
            message: originalMessage,
            premises: request.premises,
            exclusionPremisses: request.exclusionPremisses,
            dataSourceID: dataSourceID,
          })

          if (error) {
            if (Errors.matchError(error, ResourceNotFoundError)) {
              throw new NotFoundException()
            }
            if (Errors.matchError(error, InvalidInputError)) {
              throw new BadRequestException(error.message)
            }
            throw new InternalServerErrorException()
          }
        }
      },
    )
  }

  async toggleActive(
    ctx: Context,
    companyID: string,
    message: string,
    dataSourceID: number,
    isActive: boolean,
  ): Promise<void> {
    return this.transactionExecutor.exec<void>(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new ToggleKeyMessageActiveUseCase({
          keyMessageDAO: this.keyMessageRepository,
          companyDAO: this.companyRepository,
        })

        const [error] = await useCase.execute(txCtx, {
          companyID,
          message,
          dataSourceID,
          isActive,
        })

        if (error) {
          this.logger.error(
            txCtx,
            `Falha ao alterar status da mensagem-chave: ${companyID}/${message}/${dataSourceID}`,
            error,
          )
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async updateRules(
    ctx: Context,
    companyID: string,
    message: string,
    dataSourceIDs: number[],
    rules: string,
    exclusionPremisses?: string,
  ): Promise<void> {
    return this.transactionExecutor.exec<void>(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [companyError, company] = await this.companyRepository.fetchOne(
          txCtx,
          { id: companyID },
        )
        if (companyError) {
          throw new NotFoundException('Company not found')
        }

        const [fetchError, existingMessages] =
          await this.keyMessageRepository.fetchMany(txCtx, {
            companyInternalID: company!.internalID,
            message: message,
          })

        if (fetchError) {
          throw new InternalServerErrorException()
        }

        const [, messages] = existingMessages

        for (const existingMsg of messages) {
          if (!dataSourceIDs.includes(existingMsg.dataSourceID)) {
            await this.keyMessageRepository.toggleActive(
              txCtx,
              company!.internalID,
              message,
              existingMsg.dataSourceID,
              false,
            )
          }
        }

        for (const dataSourceID of dataSourceIDs) {
          const existingMsg = messages.find(
            (msg) => msg.dataSourceID === dataSourceID,
          )

          if (existingMsg) {
            const updateInput: Partial<KeyMessage> = {
              companyInternalID: company!.internalID,
              message: message,
              dataSourceID: dataSourceID,
              rules: rules,
            }

            if (typeof exclusionPremisses !== 'undefined') {
              updateInput.exclusionRules = exclusionPremisses
            }

            const [updateError] = await this.keyMessageRepository.update(
              txCtx,
              updateInput,
            )

            if (updateError) {
              throw new InternalServerErrorException()
            }

            if (!existingMsg.isActive) {
              await this.keyMessageRepository.toggleActive(
                txCtx,
                company!.internalID,
                message,
                dataSourceID,
                true,
              )
            }
          } else {
            const [dataSourceError, dataSource] =
              await this.dataSourceRepository.fetchOne(txCtx, dataSourceID)

            if (dataSourceError || !dataSource) {
              throw new BadRequestException('Fonte de dados inválida')
            }

            const keyMessageBaseModel: Partial<BaseModel<KeyMessage>> = {
              companyInternalID: company!.internalID,
              message: message,
              rules: rules,
              exclusionRules: exclusionPremisses,
              dataSource: dataSource,
              dataSourceID: dataSource.id,
              startDate: new Date(),
              endDate: null,
              isActive: true,
            }

            const [createError] = await this.keyMessageRepository.save(
              txCtx,
              keyMessageBaseModel as BaseModel<KeyMessage>,
            )

            if (createError) {
              throw new InternalServerErrorException()
            }
          }
        }
      },
    )
  }

  async list(
    ctx: Context,
    companyID: string,
    paginator: Paginator<KeyMessage>,
  ): Promise<Paged<KeyMessageResponse>> {
    const [companyError, company] = await this.companyRepository.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      throw new InternalServerErrorException(
        `Ocorreu um erro ao buscar a empresa ${companyID}`,
      )
    }

    if (!company) {
      throw new NotFoundException('Empresa não existe')
    }

    const [error, paginatedKeyMessages] =
      await this.keyMessageRepository.fetchMany(
        ctx,
        {
          companyInternalID: company.internalID,
        },
        { ...paginator, order: { ...paginator.order, messageOrder: 'ASC' } },
      )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao listar as mensagens-chave da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        'Ocorreu um erro ao listar as mensagens-chave',
      )
    }
    const [, keyMessages] = paginatedKeyMessages

    const groupedMap = new Map<string, KeyMessage[]>()

    for (const keyMessage of keyMessages) {
      const groupKey = `${keyMessage.message}|${keyMessage.rules}|${
        keyMessage.exclusionRules || ''
      }`
      if (!groupedMap.has(groupKey)) {
        groupedMap.set(groupKey, [])
      }
      groupedMap.get(groupKey)!.push(keyMessage)
    }

    const elements: KeyMessageResponse[] = []

    for (const group of groupedMap.values()) {
      const allActive = group.every((km) => km.isActive)
      const activeMessages = group.filter((km) => km.isActive)
      const messagesToShow = activeMessages.length > 0 ? activeMessages : group

      if (messagesToShow.length === 1) {
        const km = messagesToShow[0]
        elements.push({
          companyID: company.id,
          message: km.message,
          premises: km.rules,
          exclusionPremisses: km.exclusionRules,
          messageOrder: km.messageOrder,
          dataSource: km.dataSource,
          isActive: km.isActive,
          dataSourceIDs: [km.dataSourceID],
        })
      } else {
        const firstKm = messagesToShow[0]

        elements.push({
          companyID: company.id,
          message: firstKm.message,
          premises: firstKm.rules,
          exclusionPremisses: firstKm.exclusionRules,
          messageOrder: Math.min(
            ...messagesToShow.map((km) => km.messageOrder),
          ),
          dataSource: messagesToShow.map((km) => km.dataSource),
          isActive: allActive,
          dataSourceIDs: group.map((km) => km.dataSourceID), // Todos os IDs, não apenas ativos
        })
      }
    }
    elements.sort((a, b) => a.messageOrder - b.messageOrder)

    return {
      elements,
      total: elements.length,
      pages: Math.ceil(elements.length / paginator.limit),
    } as Paged<KeyMessageResponse>
  }
}
