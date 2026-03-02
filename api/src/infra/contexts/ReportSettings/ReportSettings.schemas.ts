import { z } from 'zod'

import { UpdateReportSettingRequest } from '@shared/models'

export const UpdateReportSettingSchema: z.ZodType<UpdateReportSettingRequest> =
  z
    .object({
      slideID: z.string().min(24).max(36),
      screenID: z.string().length(36),
      monitoringType: z.enum(['daily', 'monthly']),
      dataSourceType: z.enum(['press', 'socialNetwork']),
      removedThemes: z.array(z.number()),
      spokeperson: z.number().nonnegative().optional().or(z.undefined()),
    })
    .required()
