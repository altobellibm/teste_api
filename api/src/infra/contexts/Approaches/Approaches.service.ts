import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'

import { SearchResponse } from '@shared/models'

import { Context, Paginator } from '@/domain'
import { Approach, ApproachDAO } from '@/domain/Approach'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'

export type SearchInput = {
  name: string
  paginator: Paginator<Approach>
}

@Injectable()
export class ApproachesService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.ApproachDAO)
    private readonly approachDAO: ApproachDAO,
  ) {}

  async searchApproaches(
    ctx: Context,
    input: SearchInput,
  ): Promise<SearchResponse[]> {
    const { name } = input

    const [error, paginatedElements] =
      await this.approachDAO.fetchManyAsKeyValues(ctx, name)
    if (error) {
      this.logger.error(ctx, 'ocorreu um erro ao buscar as abordagens', error)
      throw new InternalServerErrorException(
        'erro inesperado ao buscar as abordagens',
      )
    }

    const [, elements] = paginatedElements

    return elements.map(
      (element: Approach): SearchResponse => ({
        text: element.name,
        value: element.internalID,
      }),
    )
  }
}
