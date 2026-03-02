import { Response } from 'express'

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { InjectionKeys } from '@/infra/modules'
import { ExtendedRequest, Secured, UUIDGenerator } from '@/infra/utils'

import { Context } from '@/domain'
import { SessionCtxKey, SessionDAO } from '@/domain/Session'
import {
  SessionIDTokenName,
  clearSecurityToken,
  getSecurityToken,
} from './security-tokens'

@Injectable()
export class SecureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(InjectionKeys.SessionDAO)
    private readonly sessionDAO: SessionDAO,
  ) {}

  async canActivate(execCtx: ExecutionContext): Promise<boolean> {
    const req = execCtx.switchToHttp().getRequest<ExtendedRequest>()
    this.addRequestMetadataIfNeeded(req)

    const res = execCtx.switchToHttp().getResponse<Response>()
    const securedOptions = this.reflector.get(Secured, execCtx.getHandler())
    if (!securedOptions) return true
    if (!req.cookies[SessionIDTokenName])
      throw new UnauthorizedException('missing token error')
    const [cookieError, sessionID] = getSecurityToken(req)
    if (cookieError) throw new UnauthorizedException('cookie error')
    const [error, session] = await this.sessionDAO.fetchOne(req.ctx, {
      id: sessionID,
      expiredAt: {
        IsNull: 'true',
      },
    })
    if (error) {
      clearSecurityToken(res)
      res.status(401).send()
      return false
    }
    if (
      securedOptions.requiredRoles &&
      !securedOptions.requiredRoles?.includes(session.user.role)
    ) {
      throw new ForbiddenException()
    }
    req.ctx = req.ctx.add(SessionCtxKey, session)
    return true
  }

  private addRequestMetadataIfNeeded(extendedRequest: ExtendedRequest): void {
    if (!extendedRequest.ctx)
      extendedRequest.ctx = new Context(new UUIDGenerator().deterministic())
  }
}
