import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  ClassificationTest,
  ClassificationTestDAO,
} from '@/domain/ClassificationTest'
import { ApplicationError } from '../shared'

export type GetClassificationTestsInput = {
  companyID: string
}

export class GetClassificationTestsUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly classificationTestDAO: ClassificationTestDAO

  constructor(constructor: {
    companyDAO: CompanyDAO
    classificationTestDAO: ClassificationTestDAO
  }) {
    this.companyDAO = constructor.companyDAO
    this.classificationTestDAO = constructor.classificationTestDAO
  }

  async execute(
    ctx: Context,
    input: GetClassificationTestsInput,
  ): PromisedResult<ClassificationTest[]> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) {
      return [
        new ApplicationError(
          `ocorreu um erro ao carregar a empresa ${input.companyID}`,
        ),
      ]
    }

    const [testsError, tests] =
      await this.classificationTestDAO.fetchByCompanyInternalID(
        ctx,
        company.internalID,
      )
    if (testsError) return [testsError]

    return [undefined, tests]
  }
}
