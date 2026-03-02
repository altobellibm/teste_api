import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'

import {
  DataSourceResponse,
  emptyPage,
  Paged,
  SearchResponse,
  UserData,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, Filter, Paginator } from '@/domain'
import { DataSource, DataSourceDAO } from '@/domain/DataSource'
import { Role, RoleDAO } from '@/domain/Role'
import { UserDAO } from '@/domain/User'
import { Logger } from '@/domain/shared/Logger'

export type SearchRolesInput = {
  name: string
  paginator: Paginator<Role>
}

@Injectable()
export class CommonService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.RoleDAO)
    private readonly roleDAO: RoleDAO,
    @Inject(InjectionKeys.DataSourceDAO)
    private readonly dataSourceDAO: DataSourceDAO,
    @Inject(InjectionKeys.UserDAO)
    private readonly userDAO: UserDAO,
  ) {}

  async searchRoles(
    ctx: Context,
    input: SearchRolesInput,
  ): Promise<SearchResponse[]> {
    const { name, paginator } = input

    const filter: Filter<Role> = {}
    if (input.name?.trim().length) {
      filter.name = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedElements] = await this.roleDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: {
          ...paginator.order,
          name: 'ASC',
        },
      },
    )
    if (error) {
      this.logger.error(ctx, 'ocorreu um erro ao buscar os papéis', error)
      throw new InternalServerErrorException(
        'erro inesperado ao buscar os papeis',
      )
    }

    const [, elements] = paginatedElements

    return elements.map(
      (element: Role): SearchResponse => ({
        text: element.name,
        value: element.id,
      }),
    )
  }

  async listAllDataSources(ctx: Context): Promise<Paged<DataSourceResponse>> {
    const [error, paginatedDataSources] = await this.dataSourceDAO.fetchMany(
      ctx,
      {},
    )
    if (error) {
      this.logger.error(
        ctx,
        'ocorreu um erro ao carregar os datasources',
        error,
      )
      throw new InternalServerErrorException(
        'erro inesperado ao carregar datasources',
      )
    }
    const [total, dataSources] = paginatedDataSources
    if (!total) return emptyPage<DataSourceResponse>()
    return {
      total,
      pages: Math.ceil(total / 100),
      elements: dataSources.map(
        (dataSource: DataSource): DataSourceResponse => ({ ...dataSource }),
      ),
    }
  }

  async listAllUsers(ctx: Context): Promise<UserData[]> {
    const [error, users] = await this.userDAO.fetchAll(ctx, ctx.session.userID)
    if (error) {
      this.logger.error(ctx, 'ocorreu um erro ao carregar os usuários', error)
      throw new InternalServerErrorException()
    }

    if (!users.length) return []
    return users.map(
      (user) =>
        ({
          id: user.id,
          name: user.name,
          email: user.email,
        }) as UserData,
    )
  }
}
