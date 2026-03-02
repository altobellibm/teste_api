import { BaseModel, Context, Paginated, Paginator, Res, Result } from '@/domain'

export interface SalvableDAO<T> {
  save(ctx: Context, model: BaseModel<T>): Promise<Result<T>>
}

export interface FindableDAO<T> {
  find(ctx: Context, id: string): Promise<Result<T>>
}

export interface DeletableDAO {
  delete(ctx: Context, id: string): Promise<Result<void>>
}

export interface ListableDAO<T> {
  list(
    ctx: Context,
    filter: Partial<T>,
    paginator: Paginator<T>,
  ): Promise<Result<Paginated<T>>>
}

export interface SearchableDAO<T> {
  search(
    ctx: Context,
    companyInternalID: number,
    search?: string,
  ): Promise<Res<T[]>>
}

export interface ExtendedSearchableDAO<T> extends SearchableDAO<T> {
  searchMultipleCompanies(
    ctx: Context,
    companyInternalIDs: number[],
    search?: string,
  ): Promise<Res<T[]>>
}
