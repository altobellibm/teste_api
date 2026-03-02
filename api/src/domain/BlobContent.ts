import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type Blob = {
  id: string
  content: Buffer
  mime: string
}

export interface BlobDAO {
  save(ctx: Context, model: BaseModel<Blob>): PromisedResult<Blob>
  fetchMany(
    ctx: Context,
    filter: Filter<Blob>,
    paginator: Paginator<Blob>,
  ): PromisedResult<Paginated<Blob>>
  fetchOne(ctx: Context, filter: Filter<Blob>): PromisedResult<Blob>
  delete(ctx: Context, id: string): PromisedResult<void>
}
