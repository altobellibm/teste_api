import { Context, Paginated, Paginator, PromisedResult } from '@/domain'

export type Log = {
  channelName?: string
  clipperName: string
  companyID: string
  log: string
  postID: string
  traceback?: string
  tuple: string | object
  uploadID: string
}

export interface LogDAO {
  fetchOne(
    ctx: Context,
    uploadId: string,
    companyId: string,
    idPost: string,
  ): PromisedResult<Log>

  fetchMany(
    ctx: Context,
    filter: Partial<Log>,
    paginator?: Paginator<Log>,
  ): PromisedResult<Paginated<Log>>
  deleteMany(
    ctx: Context,
    companyId: string,
    uploadIds: string[],
  ): PromisedResult<void>
}
