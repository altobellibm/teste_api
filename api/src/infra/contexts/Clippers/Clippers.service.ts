import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { ClipperTemplate, SearchResponse } from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, Keys, Paginator } from '@/domain'
import { Clipper, ClipperDAO } from '@/domain/Clipper'
import {
  Filter,
  ResourceNotFoundError,
  StgGetUrlInput,
  StorageProvider,
  Str,
} from '@/domain/shared'
import { Logger } from '@/domain/shared/Logger'
import { extractPathFromUrl as extractPathFromURL } from '@/infra/utils'
import { Env } from '@/envs'
import { Errors } from '@shared/errors'

@Injectable()
export class ClippersService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.ClipperDAO)
    private readonly clipperDAO: ClipperDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
  ) {}

  async listClippers(
    ctx: Context,
    paginator: Paginator<Clipper>,
    name?: string,
  ): Promise<SearchResponse[]> {
    const filter: Filter<Clipper> = {}
    if (name) {
      filter.name = {
        Like: `%${name}%`,
      }
    }
    const [error, paginatedElements] = await this.clipperDAO.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: { ...paginator.order },
      },
    )
    if (error) {
      this.logger.error(ctx, `failed to load clippers`, error)
      throw new InternalServerErrorException()
    }

    const [, elements] = paginatedElements
    const response = elements.map((element: Clipper): SearchResponse => {
      return {
        text: `${Str.from(element.name).initCap} [${Str.from(element.dataSource.name).initCap}]`,
        value: element.id,
      }
    })
    return response
  }

  async getTemplateLink(ctx: Context): Promise<ClipperTemplate> {
    return { fileLink: await this.getURL(ctx) }
  }

  private async getURL(ctx: Context): Promise<string> {
    const storageGetInput: StgGetUrlInput = {
      container: Keys.BucketSpreadsheet,
      key: extractPathFromURL(String(process.env[Env.CLIPPER_TEMPLATE_URL])),
      expires: String(process.env[Env.EXAMPLE_TEMPLATE_EXPIRES_IN_SECONDS]),
    }

    const [errorStorage, url] = await this.storageProvider.getURL(
      ctx,
      storageGetInput,
    )

    if (errorStorage) {
      if (!Errors.matchError(errorStorage, ResourceNotFoundError)) {
        throw new NotFoundException('template não encontrado')
      }
    }

    if (!url) {
      throw new NotFoundException('template não encontrado')
    }

    return url
  }
}
