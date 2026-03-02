import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'
import { PostKeyMessage, PostKeyMessageDAO } from '@/domain/PostKeyMessage'
import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { PostKeyMessageEntity } from './PostKeyMessage.entity'

@Injectable()
export class PostKeyMessageRepository implements PostKeyMessageDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    model: BaseModel<PostKeyMessage>,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error] = await asyncResult(
      entityManager.query(
        `INSERT INTO cpostcommensagemchave (idempresa, idpost, idmensagem) 
         VALUES ($1, $2, $3)`,
        [model.companyInternalID, model.postID, model.messageOrder],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<PostKeyMessage>,
    paginator?: Paginator<PostKeyMessage>,
  ): PromisedResult<Paginated<PostKeyMessage>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PostKeyMessageEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter as any }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter as any,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order || { messageOrder: 'ASC' },
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, [total, entities.map((entity) => entity.model)]]
  }

  async delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
    messageOrder: number,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PostKeyMessageEntity,
    )

    const [error] = await asyncResult(
      repository.delete({
        companyInternalID,
        postID,
        messageOrder,
      }),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async deleteAllForPost(
    ctx: Context,
    companyInternalID: number,
    postID: string,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PostKeyMessageEntity,
    )

    const [error] = await asyncResult(
      repository.delete({
        companyInternalID,
        postID,
      }),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchByPostIDs(
    ctx: Context,
    companyInternalID: number,
    postIDs: string[],
  ): PromisedResult<PostKeyMessage[]> {
    if (postIDs.length === 0) {
      return [undefined, []]
    }

    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PostKeyMessageEntity,
    )

    const [error, entities] = await asyncResult(
      repository
        .createQueryBuilder('pkm')
        .where('pkm.companyInternalID = :companyInternalID', {
          companyInternalID,
        })
        .andWhere('pkm.postID IN (:...postIDs)', { postIDs })
        .leftJoinAndSelect('pkm.keyMessage', 'km')
        .leftJoinAndSelect('km.companyEntity', 'company')
        .leftJoinAndSelect('km.dataSource', 'ds')
        .orderBy('pkm.messageOrder', 'ASC')
        .getMany(),
    )
    if (error) return [parseErrorType(error)]

    const models = entities
      .map((entity) => {
        try {
          return entity.model
        } catch (modelError) {
          console.error(
            'Error mapping PostKeyMessage entity to model:',
            modelError,
          )
          return null
        }
      })
      .filter((model): model is PostKeyMessage => model !== null)

    return [undefined, models]
  }
}
