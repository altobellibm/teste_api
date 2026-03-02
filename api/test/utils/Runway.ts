import { Context, Result } from '@/domain'
import { CompanyRepository } from '@/infra/modules/sql/entities/Company'
import { UserRepository } from '@/infra/modules/sql/entities/User'
import { DataSource } from 'typeorm'

type SupportedType = 'User' | 'Company'

// Needed for loop on assertAndSave
const validTypes: SupportedType[] = ['User', 'Company']

/**
 * Assumptions:
 * 1. All types have a UUID field
 * 2. All repositories have insert method with the following signature insert(ctx: Context, item: T): Promise<Possible<T>>
 * 3. All repositories have get method with the following signature get(ctx: Context, itemId: string): Promise<Possible<T>>
 * 4. Supported types are ordered by their dependencies in the database
 * 5. When calling the "add" method, any dependencies witch are not null will be added to the database
 */

type Items = Record<string, Record<any, any>>
type Repositories = Record<string, any>

export class Runway {
  private readonly items: Items = {}
  private readonly repositories: Repositories = {}

  constructor(private readonly dataSource: DataSource) {
    this.repositories['User'] = new UserRepository(dataSource)
    this.repositories['Company'] = new CompanyRepository(dataSource)

    for (const typeName in this.repositories) {
      this.items[typeName] = {}
    }
  }

  add(itemName: SupportedType, item: any) {
    const id = item.uuid ?? item.id
    this.items[itemName][id] = item
  }

  get(itemName: SupportedType, itemId: string): Result<any> {
    const item = this.items[itemName]?.[itemId]
    if (!item) {
      return Result.empty()
    }
    return Result.from(item)
  }

  repo(itemName: SupportedType): Result<any> {
    const repo = this.repositories[itemName]
    if (!repo) {
      return Result.empty()
    }
    return Result.from(repo)
  }

  async save() {
    const ctx = Context.dummy()
    for (const validType of validTypes) {
      const repo = this.repositories[validType]
      const typeItems = this.items[validType]
      if (!typeItems) return
      for (const item of Object.values(typeItems)) {
        await repo.save(ctx, item)
      }
    }
  }
}
