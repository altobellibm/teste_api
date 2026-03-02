import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import { Context, PromisedResult, asyncResult, emptyResult } from '@/domain'
import {
  CreatePostThemeInput,
  DeletePostThemeInput,
  PostThemeDAO,
  UpdatePostThemeInput,
} from '@/domain/Post'
import { parseErrorType } from '../../shared'
import { getEntityManager, setDbSessionUser } from '../../utils'
import { PostThemeEntity } from './PostTheme.entity'

@Injectable()
export class PostThemeRepository implements PostThemeDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(
    ctx: Context,
    input: UpdatePostThemeInput,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const repository = entityManager.getRepository(PostThemeEntity)

    await setDbSessionUser(entityManager, ctx)

    const fieldsToUpdate: NodeJS.Dict<number> = {}
    if (input.themeInternalID) {
      fieldsToUpdate.themeInternalID = input.themeInternalID
    }

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(PostThemeEntity)
        .set(fieldsToUpdate)
        .where('postID = :postID', { postID: input.postID })
        .andWhere('companyInternalID = :companyInternalID', {
          companyInternalID: input.companyInternalID,
        })
        .andWhere('brandInternalID = :brandInternalID', {
          brandInternalID: input.brandInternalID,
        })
        .andWhere('themeInternalID = :themeInternalID', {
          themeInternalID: input.oldThemeInternalID,
        })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async delete(
    ctx: Context,
    input: DeletePostThemeInput,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const repository = entityManager.getRepository(PostThemeEntity)

    await setDbSessionUser(entityManager, ctx)

    const [error] = await asyncResult(
      repository.delete({
        postID: input.postID,
        companyInternalID: input.companyInternalID,
        brandInternalID: input.brandInternalID,
        themeInternalID: input.themeInternalID,
      }),
    )

    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async create(
    ctx: Context,
    input: CreatePostThemeInput,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const repository = entityManager.getRepository(PostThemeEntity)

    await setDbSessionUser(entityManager, ctx)

    const [error] = await asyncResult(
      repository.insert({
        postID: input.postID,
        companyInternalID: input.companyInternalID,
        brandInternalID: input.brandInternalID,
        themeInternalID: input.themeInternalID,
      }),
    )

    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
