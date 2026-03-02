import { Context, PromisedResult } from '@/domain'
import { PromptDAO } from '@/domain/Prompt'
import { Logger } from '@/domain/shared/Logger'

export interface InitializeDefaultPromptsInput {
  companyID: string
}

export class InitializeDefaultPromptsUseCase {
  private readonly logger: Logger
  private readonly promptDAO: PromptDAO

  constructor(constructor: { logger: Logger; promptDAO: PromptDAO }) {
    this.logger = constructor.logger
    this.promptDAO = constructor.promptDAO
  }

  async execute(
    ctx: Context,
    input: InitializeDefaultPromptsInput,
  ): PromisedResult<void> {
    const [existsError, exists] = await this.promptDAO.existsByCompanyID(
      ctx,
      input.companyID,
    )
    if (existsError) {
      this.logger.error(ctx, 'failed to check if prompts exist', existsError)
      return [existsError]
    }

    if (exists) {
      return [undefined, undefined]
    }

    const [saveError] = await this.promptDAO.saveDefaultPrompts(
      ctx,
      input.companyID,
    )
    if (saveError) {
      this.logger.error(ctx, 'failed to save default prompts', saveError)
      return [saveError]
    }

    this.logger.info(
      ctx,
      `Created default prompts for company ${input.companyID}`,
    )
    return [undefined, undefined]
  }
}
