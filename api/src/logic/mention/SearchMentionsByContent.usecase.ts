import { Context, Filter, Paginator, PromisedResult, Paginated } from '@/domain'
import { Mention, MentionDAO } from '@/domain/Mentions'
import { BooleanSearchParser } from '@/infra/contexts/Mentions/utils/BooleanSearchParser'

export type SearchMentionsByContentInput = {
  baseFilter: Filter<Mention>
  content: string
  paginator?: Paginator<Mention>
}

export class SearchMentionsByContentUseCase {
  private readonly mentionDAO: MentionDAO

  constructor(dependencies: { mentionDAO: MentionDAO }) {
    this.mentionDAO = dependencies.mentionDAO
  }

  async execute(
    ctx: Context,
    input: SearchMentionsByContentInput,
  ): PromisedResult<Paginated<Mention>> {
    const { baseFilter, content, paginator } = input

    if (!content?.trim()) {
      return this.mentionDAO.fetchMany(ctx, baseFilter, paginator)
    }

    const enhancedFilter: Filter<Mention> = {
      ...baseFilter,
      publication: BooleanSearchParser.buildContentFilter(content),
    }

    return this.mentionDAO.fetchMany(ctx, enhancedFilter, paginator)
  }
}
