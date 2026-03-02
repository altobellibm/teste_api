import { Context, Filter, PromisedResult, Result } from '@/domain'

export enum UserRole {
  Admin = 'ADMIN',
  Leadership = 'CHEFIA',
  Assessor = 'ASSESSOR',
}

export enum UserStatus {
  Created = 'CRIADO',
  Canceled = 'CANCELADO',
}

export enum UserRegion {
  RJ = 'RJ',
  SP = 'SP',
  DF = 'DF',
}

export type User = {
  id: string
  name: string
  profilePic: string
  email: string
  role: UserRole
  regions?: UserRegion[]
  status: UserStatus
  createdAt: Date
  updatedAt?: Date
  companyIDs?: string[]
}

export interface UserDAO {
  save(ctx: Context, user: User): PromisedResult<User>
  fetchOne(ctx: Context, filter: Filter<User>): PromisedResult<User>
  find(ctx: Context, id: string): Promise<Result<User>>
  findByFilter(ctx: Context, filter: Partial<User>): Promise<Result<User>>
  fetchAll(ctx: Context, userID: string): PromisedResult<User[]>
  update(ctx: Context, user: User): PromisedResult<User>
}
