import { Context, emptyResult, Res } from '@/domain'
import { Str } from '@/domain/shared'
import { UserRole } from '@/domain/User'

/** @description executa autorização profunda na empresa */
export function performDeepAuthorization(
  ctx: Context,
  companyID: string,
): Res<void> {
  const session = ctx.session
  if (session.user.role === UserRole.Admin) return emptyResult

  if (Str.from(companyID).isBlank) return [new Error()]
  if (!session.user.companyIDs?.length) return [new Error()]
  if (!session.user.companyIDs.includes(companyID)) return [new Error()]

  return emptyResult
}

/** @description executa autorização profunda em qualquer uma das empresas (se pelo menos 1 for autorizada, o recurso todo é aprovado) */
export function performDeepAuthorizationOnAny(
  ctx: Context,
  ...companyIDs: string[]
): Res<void> {
  const session = ctx.session
  if (session.user.role === UserRole.Admin) return emptyResult

  for (const companyID of companyIDs) {
    if (Str.from(companyID).isBlank) return [new Error()]
    if (!session.user.companyIDs?.length) return [new Error()]
    if (session.user.companyIDs.includes(companyID)) return emptyResult
  }

  return [new Error()]
}
