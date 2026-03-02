import { Context, Result } from '@/domain'
import { User, UserDAO } from '@/domain/User'

export class UserInMemoryRepository implements UserDAO {
  private readonly items = new Map<string, User>()

  async save(_ctx: Context, user: User): Promise<Result<User>> {
    this.items.set(user.id, user)
    return Result.from(user)
  }

  async find(_ctx: Context, userId: string): Promise<Result<User>> {
    const user = this.items.get(userId)
    if (!user) {
      return Result.empty()
    }
    return Result.from(user)
  }

  async findByFilter(
    _ctx: Context,
    filter: Partial<User>,
  ): Promise<Result<User>> {
    if (!this.items.size) {
      return Result.empty()
    }

    for (const [, item] of this.items) {
      const match = Object.keys(filter).every(
        (key) => filter[key] === item[key],
      )
      if (match) {
        return Result.from(item)
      }
    }

    return Result.empty()
  }
}
