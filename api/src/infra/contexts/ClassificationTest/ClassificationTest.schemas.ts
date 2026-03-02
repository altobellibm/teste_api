import {
  CheckClassificationTestViabilityRequest,
  ClassificationTestDataSource,
  ClassificationTestStage,
  CreateClassificationTestRequest,
} from '@shared/models'
import { z } from 'zod'

const dateTransform = z.string().transform((dateStr, ctx) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Data inválida',
      })
      return z.NEVER
    }
    return dateStr
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/')
    const convertedDate = `${year}-${month}-${day}`

    const date = new Date(convertedDate)
    if (isNaN(date.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Data inválida',
      })
      return z.NEVER
    }
    return convertedDate
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: 'Data deve estar no formato DD/MM/YYYY ou YYYY-MM-DD',
  })
  return z.NEVER
})

export const CreateClassificationTestSchema: z.ZodType<CreateClassificationTestRequest> =
  z
    .object({
      companyID: z.string().uuid(),
      dataSource: z
        .array(z.nativeEnum(ClassificationTestDataSource))
        .min(1, 'Pelo menos uma fonte de dados deve ser selecionada'),
      startDate: dateTransform,
      endDate: dateTransform,
      stages: z
        .array(z.nativeEnum(ClassificationTestStage))
        .min(1, 'Pelo menos uma etapa de classificação deve ser selecionada'),
    })
    .required()
    .refine(
      (data) => {
        const startDate = new Date(data.startDate)
        const endDate = new Date(data.endDate)
        return startDate <= endDate
      },
      {
        message: 'Data de início deve ser anterior ou igual à data de fim',
        path: ['startDate'],
      },
    )

export const CheckViabilitySchema: z.ZodType<CheckClassificationTestViabilityRequest> =
  z
    .object({
      companyID: z.string().uuid(),
      dataSources: z
        .array(z.nativeEnum(ClassificationTestDataSource))
        .min(1, 'Pelo menos uma fonte de dados deve ser selecionada'),
      startDate: dateTransform,
      endDate: dateTransform,
      stages: z
        .array(z.nativeEnum(ClassificationTestStage))
        .min(1, 'Pelo menos uma etapa de classificação deve ser selecionada'),
    })
    .required()
    .refine(
      (data) => {
        const startDate = new Date(data.startDate)
        const endDate = new Date(data.endDate)
        return startDate <= endDate
      },
      {
        message: 'Data de início deve ser anterior ou igual à data de fim',
        path: ['startDate'],
      },
    )
