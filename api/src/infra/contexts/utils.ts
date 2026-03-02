import { z } from 'zod'

import { BadRequestException } from '@nestjs/common'

import { InvokeWizard } from '@shared/models'

export function pipe<T>(input: T, funcs: ((input: T) => T)[]): T {
  if (!funcs.length) return input

  let output: T = funcs[0](input)
  if (funcs.length === 1) return output

  for (let i = 1; i < funcs.length; i++) {
    output = funcs[i](output)
  }
  return output
}

export function upper(input: string | undefined): string {
  return input?.toUpperCase() ?? ''
}

export function removeAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export const InvokeWizardSchema: z.ZodType<InvokeWizard> = z
  .object({
    companyID: z.string().length(36),
  })
  .required()

export function Validate<T>(body: T, schema: z.ZodType<T>): T {
  try {
    const parsedReq = schema.parse(body)
    if (!parsedReq) {
      throw new BadRequestException('requisição inválida')
    }
    return parsedReq
  } catch (error) {
    throw new BadRequestException('requisição inválida')
  }
}
