import { Company } from '@/domain/Company'
import { User, UserRole, UserStatus } from '@/domain/User'
import { UUIDGenerator } from '@/infra/utils'
import { faker } from '@faker-js/faker'

export class Faker {
  private static readonly keyGenerator = new UUIDGenerator()

  static user(role: UserRole, partial?: Partial<User>): User {
    return {
      id: this.keyGenerator.deterministic(),
      email: partial?.email ?? faker.internet.email().toLowerCase(),
      role: role,
      status: partial?.status ?? UserStatus.Created,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as User
  }

  static company(partial?: Partial<Company>): Company {
    const name = partial?.name ?? faker.internet.domainName()
    const logo = partial?.systemLogoID ?? faker.internet.url()
    const concurrent = partial?.hasCompetitors
    const id = this.keyGenerator.deterministic(name, logo, concurrent)
    return {
      id,
      internalID: 0,
      name,
      systemLogoID: logo,
      hasCompetitors: concurrent,
    }
  }
}
