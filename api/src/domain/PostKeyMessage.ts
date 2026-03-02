import { KeyMessage } from './KeyMessage'

import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared/'

export type PostKeyMessage = {
  messageOrder: number
  companyInternalID: number
  postID: string
  keyMessage?: KeyMessage
}

export interface PostKeyMessageDAO {
  save(ctx: Context, model: BaseModel<PostKeyMessage>): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<PostKeyMessage>,
    paginator?: Paginator<PostKeyMessage>,
  ): PromisedResult<Paginated<PostKeyMessage>>
  delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
    messageOrder: number,
  ): PromisedResult<void>
  deleteAllForPost(
    ctx: Context,
    companyInternalID: number,
    postID: string,
  ): PromisedResult<void>
  fetchByPostIDs(
    ctx: Context,
    companyInternalID: number,
    postIDs: string[],
  ): PromisedResult<PostKeyMessage[]>
}
