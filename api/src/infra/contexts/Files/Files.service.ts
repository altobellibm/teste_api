import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import {
  Context,
  Errors,
  Filter,
  Paginator,
  ResourceNotFoundError,
} from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules'

interface LoadFileOutput {
  mime: string
  content: string
}

@Injectable()
export class FilesService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.BlobDAO)
    private readonly blobDAO: BlobDAO,
  ) {}

  async findMany(
    ctx: Context,
    ids: string[],
    paginator: Paginator<Blob>,
  ): Promise<Blob[]> {
    const filter: Filter<Blob> = {
      id: { In: ids },
    }

    const [error, paginatedElements] = await this.blobDAO.fetchMany(
      ctx,
      filter,
      paginator,
    )
    if (error) {
      this.logger.error(ctx, `ocorreu um erro ao buscar os arquivos`, error)
      throw new InternalServerErrorException(
        'erro inesperado ao buscar os arquivos',
      )
    }

    const [, elements] = paginatedElements
    return elements
  }

  async find(ctx: Context, id: string): Promise<LoadFileOutput | null> {
    const [fetchError, blob] = await this.blobDAO.fetchOne(ctx, { id })
    if (fetchError) {
      if (Errors.matchError(fetchError, ResourceNotFoundError)) {
        return null
      }
      this.logger.error(
        ctx,
        `ocorreu um erro ao carregar o arquivo com id: ${id}`,
        fetchError,
      )
      throw new InternalServerErrorException()
    }
    if (!blob) return null
    return {
      mime: blob.mime,
      content: blob.content.toString(),
    }
  }

  async delete(ctx: Context, id: string): Promise<void> {
    const [fetchError] = await this.blobDAO.fetchOne(ctx, { id })
    if (fetchError) {
      if (Errors.matchError(fetchError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [deleteError] = await this.blobDAO.delete(ctx, id)
    if (deleteError) throw new InternalServerErrorException()
  }
}
