import { z } from 'zod'

import { CreateReport, ReportMonitoringType, ReportType } from '@shared/models'
import { pipe, upper } from '../utils'

export const CreateReportSchema: z.ZodType<CreateReport> = z
  .object({
    name: z
      .string()
      .min(5)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    type: z.nativeEnum(ReportType),
    monitoringType: z.nativeEnum(ReportMonitoringType),
    startDate: z
      .string()
      .regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/),
  })
  .required()

export const BatchDeleteReportsSchema = z
  .object({
    reportIds: z.array(z.string().uuid()).nonempty(),
  })
  .strict()
