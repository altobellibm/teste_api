import { Context, PromisedResult, asyncResult, emptyResult } from '@/domain'
import { PostDAO, UpdatePostInput } from '@/domain/Post'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { parseErrorType } from '../../shared'
import { getEntityManager, setDbSessionUser } from '../../utils'

@Injectable()
export class PostRepository implements PostDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(ctx: Context, input: UpdatePostInput): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    await setDbSessionUser(entityManager, ctx)

    const fieldsToUpdate: Record<string, string | number | boolean> = {}

    if (input.polarityInternalID !== undefined) {
      fieldsToUpdate.idpolaridade = input.polarityInternalID
    }

    if (input.roleInternalID !== undefined) {
      fieldsToUpdate.idpapel = input.roleInternalID
    }

    if (input.approachInternalID !== undefined) {
      fieldsToUpdate.idabordagem = input.approachInternalID
    }

    if (ctx.session?.userID) {
      fieldsToUpdate.tem_alteracoes = true
      fieldsToUpdate.ultimo_editado_por = ctx.session.userID
    }

    const setClause = Object.keys(fieldsToUpdate)
      .map((key, i) => `${key} = $${i + 1}`)
      .join(', ')

    const timestampClause =
      ctx.session?.userID ? ', ultimo_editado_em = now()' : ''
    const paramCount = Object.keys(fieldsToUpdate).length

    const query = `
      UPDATE fpost 
      SET ${setClause}${timestampClause}
      WHERE idpost = $${paramCount + 1} 
        AND idempresa = $${paramCount + 2}
    `

    const [error] = await asyncResult(
      entityManager.query(query, [
        ...Object.values(fieldsToUpdate),
        input.id,
        input.companyInternalID,
      ]),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    await setDbSessionUser(entityManager, ctx)
    const [error] = await asyncResult(
      entityManager.query('SELECT public.removerpost($1, $2)', [
        companyInternalID,
        postID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
