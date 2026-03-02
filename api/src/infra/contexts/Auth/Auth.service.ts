import jwt, { SigningKeyCallback, VerifyErrors } from 'jsonwebtoken'
import jwks, { SigningKey } from 'jwks-rsa'

import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'

import { InjectionKeys } from '@/infra/modules'

import {
  asyncResult,
  Context,
  emptyResult,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { UserDAO } from '@/domain/User'

import { Session, SessionDAO } from '@/domain/Session'
import { Logger } from '@/domain/shared/Logger'
import { Env } from '@/envs'
import { IDGenerator } from '@/logic/shared'
import { ConfigService } from '@nestjs/config'

type CognitoTokenStruct = {
  email: string
}

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.UserDAO)
    private readonly userDAO: UserDAO,
    @Inject(InjectionKeys.SessionDAO)
    private readonly sessionDAO: SessionDAO,
  ) {}

  async createSession(ctx: Context, idToken: string): PromisedResult<Session> {
    const [error, userEmail] = await asyncResult(this.verifyToken(idToken))
    if (error) throw new UnauthorizedException()
    const [userError, user] = await this.userDAO.fetchOne(ctx, {
      email: userEmail,
    })
    if (userError) return [userError]
    const session = {
      id: this.idGenerator.deterministic(userEmail, new Date().toString()),
      userID: user.id,
      createdAt: new Date(),
    } as Session
    const [saveError, newSession] = await this.sessionDAO.create(ctx, session)
    if (saveError) return [saveError]

    return [undefined, newSession]
  }

  async deleteSession(ctx: Context): PromisedResult<void> {
    const [findSessionError, existingSession] = await this.sessionDAO.fetchOne(
      ctx,
      { id: ctx.session.id },
    )
    if (findSessionError) {
      if (!Errors.matchError(findSessionError, ResourceNotFoundError)) {
        return [findSessionError]
      }
    }
    if (existingSession) {
      const [deleteError] = await this.sessionDAO.delete(ctx, [
        existingSession.id,
      ])
      if (deleteError) return [deleteError]
    }
    return emptyResult
  }

  private verifyToken(token: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const issuer = this.configService.get<string>(Env.AWS_COGNITO_ISSUER)
      jwt.verify(
        token,
        (header, callback) => this.getKey(header, callback),
        {
          issuer,
          algorithms: ['RS256'],
        },
        (err: VerifyErrors | null, decodedToken: CognitoTokenStruct) => {
          if (err) {
            this.logger.error(new Context(''), 'error', err.message)
            return reject(err)
          }
          resolve(decodedToken.email)
        },
      )
    })
  }

  private getKey(header: jwt.JwtHeader, callback: SigningKeyCallback) {
    const issuer = this.configService.get<string>(Env.AWS_COGNITO_ISSUER)
    const jwksClient = jwks({ jwksUri: `${issuer}/.well-known/jwks.json` })
    jwksClient.getSigningKey(header.kid as string, (error, key: SigningKey) => {
      if (error) {
        callback(error, undefined)
      } else {
        const signingKey = key['publicKey'] || key['rsaPublicKey']
        callback(null, signingKey)
      }
    })
  }
}
