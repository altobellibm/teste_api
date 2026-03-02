import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  CreateSpokespersonRequest,
  emptyPage,
  Paged,
  SpokespersonResponse,
  UpdateSpokespersonRequest,
} from '@shared/models'

import { TransactionalExecutor } from '@/infra/modules/sql'

import { CreateSpokespersonsUseCase } from '@/logic'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import { Context, Paginator, ResourceNotFoundError } from '@/domain'
import { BlobDAO } from '@/domain/BlobContent'
import { CompanyDAO } from '@/domain/Company'
import {
  Constraint,
  ConstraintDAO,
  ConstraintFilter,
} from '@/domain/Constraint'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { UpdateSpokespersonUseCase } from '@/logic/UpdateSpokespersons.usecase'

type InputOrder = { name: string; pj: boolean }

function convertPaginator(paginator: Paginator<InputOrder>) {
  return {
    limit: paginator.limit,
    offset: paginator.offset,
    order: { predicate: paginator.order?.name || 'ASC' },
  }
}
@Injectable()
export class SpokespeopleService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyRepository: CompanyDAO,
    @Inject(InjectionKeys.ConstraintDAO)
    private readonly constraintRepository: ConstraintDAO,
    @Inject(InjectionKeys.BlobDAO)
    private readonly blobRepository: BlobDAO,
  ) {}

  async create(
    ctx: Context,
    request: CreateSpokespersonRequest,
  ): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateSpokespersonsUseCase({
          idGenerator: this.idGenerator,
          companyDAO: this.companyRepository,
          constraintDAO: this.constraintRepository,
          blobDAO: this.blobRepository,
        })

        const [error] = await useCase.execute(txCtx, { ...request })
        if (error) {
          if (
            Errors.matchError(error, InvalidInputError) ||
            Errors.matchError(error, ResourceNotFoundError)
          ) {
            throw new BadRequestException()
          }
          throw new InternalServerErrorException()
        }
      },
    )
  }

  async list(
    ctx: Context,
    companyID: string,
    paginator: Paginator<InputOrder>,
    onlyActive: boolean = true,
  ): Promise<Paged<SpokespersonResponse>> {
    const companyResult = await this.companyRepository.find(ctx, companyID)
    if (companyResult.isErrored) throw new InternalServerErrorException()
    if (!companyResult.hasValue) throw new NotFoundException()
    const newPaginator: Paginator<Constraint> = convertPaginator(paginator)

    const filter: ConstraintFilter = {
      companyInternalID: companyResult.value.internalID,
    }

    if (onlyActive) {
      filter.endDate = null
    }

    const [error, listedConstraints] =
      await this.constraintRepository.fetchMany(ctx, filter, newPaginator)
    if (error)
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao listar os porta-vozes!',
      )
    const [total, constraints] = listedConstraints
    if (!total || !constraints?.length) return emptyPage<SpokespersonResponse>()
    return {
      total,
      elements: constraints.map(
        (item: Constraint): SpokespersonResponse => ({
          id: item.id,
          name: item.predicate,
          pj: item.pj,
          scoreCena: item.scoreCena,
          variations:
            item.variations ?
              item.variations.split(';').filter((s) => s.trim())
            : [],
          isActive: !item.endDate,
        }),
      ),
      pages: Math.ceil(total / newPaginator.limit),
    } as Paged<SpokespersonResponse>
  }

  async update(
    ctx: Context,
    id: string,
    request: UpdateSpokespersonRequest,
  ): Promise<SpokespersonResponse> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<SpokespersonResponse> => {
        const useCase = new UpdateSpokespersonUseCase({
          constraintDAO: this.constraintRepository,
        })

        const [error, updatedSpokesperson] = await useCase.execute(txCtx, {
          id,
          ...request,
        })

        if (error) {
          if (error instanceof ResourceNotFoundError) {
            throw new NotFoundException(error.message)
          }
          throw new InternalServerErrorException()
        }
        return {
          id: updatedSpokesperson.id,
          name: updatedSpokesperson.predicate,
          pj: updatedSpokesperson.pj,
          scoreCena: updatedSpokesperson.scoreCena,
          variations:
            updatedSpokesperson.variations ?
              updatedSpokesperson.variations.split(';').filter((s) => s.trim())
            : [],
        }
      },
    )
  }

  async toggle(ctx: Context, id: string, isActive: boolean): Promise<void> {
    const constraintResult = await this.constraintRepository.find(ctx, id)
    if (constraintResult.isErrored)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao buscar o porta-voz',
      )
    if (!constraintResult.hasValue)
      throw new NotFoundException('Porta-voz não encontrado')

    const constraint = constraintResult.value

    const [toggleError] = await this.constraintRepository.toggle(
      ctx,
      id,
      constraint.companyInternalID,
      isActive,
    )
    if (toggleError)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao alterar o status do porta-voz',
      )
  }

  async delete(ctx: Context, id: string): Promise<void> {
    await this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const constraintResult = await this.constraintRepository.find(txCtx, id)
        if (constraintResult.isErrored)
          throw new InternalServerErrorException(
            'Ocorreu um erro ao buscar o porta-voz',
          )
        if (!constraintResult.hasValue)
          throw new NotFoundException('Porta-voz não encontrado')
        const result = await this.constraintRepository.delete(txCtx, id)
        if (result.isErrored)
          throw new InternalServerErrorException(
            'Ocorreu um erro ao excluir o porta-voz',
          )
      },
    )
  }

  async getSearchOptions(
    ctx: Context,
    companyID: string,
  ): Promise<{ text: string; value: number }[]> {
    const companyResult = await this.companyRepository.find(ctx, companyID)
    if (companyResult.isErrored) throw new InternalServerErrorException()
    if (!companyResult.hasValue) throw new NotFoundException()

    const [error, listedConstraints] =
      await this.constraintRepository.fetchMany(
        ctx,
        { companyInternalID: companyResult.value.internalID },
        { limit: 1000, offset: 0 },
      )

    if (error) throw new InternalServerErrorException()

    const [, constraints] = listedConstraints
    return constraints.map((constraint: Constraint) => ({
      text: constraint.predicate,
      value: constraint.internalID,
    }))
  }
}
