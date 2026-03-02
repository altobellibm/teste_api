import {
  Context,
  createPaginator,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export const MENTION_ORDER_CONFIG = {
  validFields: [
    'date',
    'potentialReach',
    'followers',
    'likes',
    'comments',
    'shares',
    'views',
    'reactions',
    'totalInteractions',
  ] as (keyof Mention)[],
  defaultOrder: 'date:DESC' as const,
} as const

export type MentionOrderBy =
  `${(typeof MENTION_ORDER_CONFIG.validFields)[number]}:${'ASC' | 'DESC'}`

export enum PolarityValue {
  POSITIVE = 'POSITIVO',
  FAVORABLE = 'FAVORAVEL',
  UNFAVORABLE = 'DESFAVORAVEL',
  NEUTRO = 'NEUTRO',
  NEGATIVE = 'NEGATIVO',
  NO_RULE = 'SEM REGRA',
}

export type Mention = {
  postID: string
  companyID: string
  channelLogoID: string
  channelInternalID: number
  channelName: string
  publisher: string
  profile: string
  publication: string
  title: string
  themes: string[]
  themeGroupIDs: number[]
  publisherType: string
  publisherTypeID: number
  potentialReach: number
  polarity: string
  stars: number
  role: string
  approach: string
  approachInternalID: number
  themeIDs: number[]
  brand: string
  brandID: string
  brandInternalID: number
  brandLogo: string
  hyperlink: string
  sourceInternalID: number
  date: Date
  time: string
  followers: number
  likes: number
  comments: number
  shares: number
  views: number
  reactions: number
  totalInteractions: number
  spokespersonInternalIDs: number[]
  spokespersons: string[]
  hasChanges: boolean
  hasNoContent: boolean
  hasTitleEqualsContent: boolean
  hasContentIssues: boolean
}

export function createMentionPaginator(
  page?: string | number,
  size?: string | number,
  orderBy?: string,
): Paginator<Mention> {
  const finalOrderBy = orderBy || MENTION_ORDER_CONFIG.defaultOrder

  return createPaginator<Mention>(
    page,
    size,
    finalOrderBy,
    MENTION_ORDER_CONFIG.validFields,
  )
}

export interface MentionDAO {
  fetchMany(
    ctx: Context,
    filter: Filter<Mention>,
    paginator?: Paginator<Mention>,
  ): PromisedResult<Paginated<Mention>>
}
