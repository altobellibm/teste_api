import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import { Constraint, ConstraintDAO } from '@/domain/Constraint'

export interface UpdateSpokespersonInput {
  id: string
  name?: string
  pj?: boolean
  scoreCena?: boolean
  variations?: string[]
}

export class UpdateSpokespersonUseCase {
  private readonly constraintDAO: ConstraintDAO

  constructor(constructor: { constraintDAO: ConstraintDAO }) {
    this.constraintDAO = constructor.constraintDAO
  }

  async execute(
    ctx: Context,
    input: UpdateSpokespersonInput,
  ): PromisedResult<Constraint> {
    const [fetchError, existingConstraint] = await this.constraintDAO.fetchOne(
      ctx,
      input.id,
    )
    if (fetchError) return [fetchError]
    if (!existingConstraint)
      return [new ResourceNotFoundError('Spokesperson not found')]

    const updates: Partial<Constraint> = {}

    if (input.name !== undefined) {
      updates.predicate = input.name
    }

    if (input.pj !== undefined) {
      updates.pj = input.pj
    }

    if (input.scoreCena !== undefined) {
      updates.scoreCena = input.scoreCena
    }

    if (input.variations !== undefined) {
      updates.variations =
        input.variations.length > 0 ? input.variations.join(';') : null
    }

    const updatedConstraint = {
      ...existingConstraint,
      ...updates,
    }

    const [updateError] = await this.constraintDAO.update(
      ctx,
      updatedConstraint,
    )
    if (updateError) return [updateError]

    return [undefined, updatedConstraint]
  }
}
