import { z } from 'zod'
import { CompanyUsersRequest } from '@shared/models'

export const CompanyUsersRequestSchema: z.ZodType<CompanyUsersRequest> = z
  .object({
    userID: z.string().uuid(),
    companyIDs: z.array(z.string().uuid()).min(1),
  })
  .required()
