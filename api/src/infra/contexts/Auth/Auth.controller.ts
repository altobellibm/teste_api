import { Request, Response } from 'express'

import {
  Controller,
  HttpStatus,
  InternalServerErrorException,
  Req,
  Res,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import { UserResponseRole } from '@shared/models'
import { SessionResponse } from '@shared/models/session'

import { authorizedResponse, clearSecurityToken } from '@/infra/modules/auth'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { Context, ResourceNotFoundError } from '@/domain'

import { AuthService } from './Auth.service'

@Controller('/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
    isPublic: true,
  })
  async handleCreateSession(
    @RequestContext() ctx: Context,
    @Req() request: Request,
    @Res() resp: Response,
  ): Promise<void> {
    const authorizationHeader = request.headers.authorization
    if (!authorizationHeader) {
      resp.status(401).json({
        message: 'Token não informado!',
      })
      return
    }
    const [error, session] = await this.authService.createSession(
      ctx,
      authorizationHeader.split(' ')[1],
    )
    if (error) {
      if (Errors.matchError(error, ResourceNotFoundError)) {
        resp.status(401).json({
          message: 'Usuário não cadastrado!',
        })
        return
      }
      resp.status(401).json({
        message: 'Não foi possível criar a sessão!',
      })
      return
    }
    authorizedResponse(resp, session.id)
      .status(200)
      .json({
        userID: session.user.id,
        userPic: session.user.profilePic,
        userName: session.user.name,
        userRole: session.user.role as string as UserResponseRole,
      })
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    isPublic: false,
  })
  async handleLoadSession(
    @RequestContext() ctx: Context,
  ): Promise<SessionResponse> {
    const session = ctx.session
    return {
      userID: session.user.id,
      userPic: session.user.profilePic,
      userName: session.user.name,
      userRole: session.user.role as string as UserResponseRole,
    }
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
    isPublic: false,
  })
  async handleDeleteSession(
    @RequestContext() ctx: Context,
    @Res() response: Response,
  ): Promise<void> {
    const [error] = await this.authService.deleteSession(ctx)
    if (error) throw new InternalServerErrorException()
    clearSecurityToken(response)
    response.status(204).send()
  }
}
