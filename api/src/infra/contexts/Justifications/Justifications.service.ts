import { Injectable, Inject } from '@nestjs/common'
import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { Justification, JustificationDAO } from '@/domain/Justification'

export type GetJustificationsInput = {
  companyID: string
  postID: string
}

@Injectable()
export class JustificationsService {
  constructor(
    @Inject(InjectionKeys.JustificationDAO)
    private readonly justificationDAO: JustificationDAO,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
  ) {}

  async getJustificationsByPostID(
    ctx: Context,
    input: GetJustificationsInput,
  ): PromisedResult<Justification[]> {
    if (!input.companyID) {
      throw new Error('Company ID is required')
    }

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [error, paginated] = await this.justificationDAO.fetchMany(ctx, {
      companyInternalID: company.internalID,
      postID: input.postID,
    })

    if (error) return [error]

    return [undefined, paginated[1]]
  }
}
