import {
  BaseModel,
  Context,
  Filter,
  KeyValue,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type CompanyUser = {
  id: string
  userID: string
  companyID: string
  createdAt: Date
}

export type CompanyUserFull = {
  id: string
  userName: string
  userEmail: string
  userProfilePic: string
  systemLogoID: string
  companyName: string
  companyID: string
  linkedDate: string
  regions?: string[]
  userID: string
}

export interface CompanyUsersDAO {
  save(ctx: Context, input: BaseModel<CompanyUser>): PromisedResult<void>
  fetchAll(
    ctx: Context,
    userID: string,
    paginator: Paginator<CompanyUserFull>,
  ): PromisedResult<Paginated<CompanyUserFull>>
  fetchCompanies(
    ctx: Context,
    userID: string,
  ): PromisedResult<KeyValue<string>[]>
  fetchMany(
    ctx: Context,
    filter: Filter<CompanyUser>,
    paginator?: Paginator<CompanyUser>,
  ): PromisedResult<Paginated<CompanyUser>>
  fetch(ctx: Context, filter: Filter<CompanyUser>): PromisedResult<CompanyUser>
  delete(ctx: Context, userID: string, companyID: string): PromisedResult<void>
}
