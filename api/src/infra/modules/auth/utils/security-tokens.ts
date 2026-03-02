import { Response } from 'express'

import { ExtendedRequest } from '@/infra/utils'

import { Res, ResourceNotFoundError } from '@/domain'

export const SessionIDTokenName = 'x-session-token'

export function authorizedResponse(res: Response, token: string): Response {
  return res.cookie(SessionIDTokenName, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  })
}

export function getSecurityToken(req: ExtendedRequest): Res<string> {
  const sessionID: string | undefined = req.cookies[SessionIDTokenName]
  if (!sessionID) return [new ResourceNotFoundError()]
  return [undefined, sessionID]
}

export function clearSecurityToken(response: Response): void {
  response.clearCookie(SessionIDTokenName)
}
