import { Context, ResourceNotFoundError, StorageProvider } from '@/domain'
import { UserDAO, UserRegion } from '@/domain/User'
import { InjectionKeys } from '@/infra/modules'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { IDGenerator } from '@/logic/shared'
import { CreateUserUseCase } from '@/logic/users/CreateUser.usecase'
import { UpdateUserUseCase } from '@/logic/users/UpdateUser.usecase'
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { Errors } from '@shared/errors'
import {
  CreateUserRequest,
  Paged,
  UserData,
  UserDetailResponse,
  UserResponseRole,
  emptyPage,
} from '@shared/models'

@Injectable()
export class UsersService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.UserDAO)
    private readonly userDAO: UserDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGeneratorDAO: IDGenerator,
  ) {}

  async fetchDetails(
    ctx: Context,
    userID: string,
  ): Promise<UserDetailResponse> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<UserDetailResponse> => {
        const [error, user] = await this.userDAO.fetchOne(txCtx, {
          id: userID,
        })
        if (error) {
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          throw new InternalServerErrorException()
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as string as UserResponseRole,
          profilePic: user.profilePic,
          regions: user.regions as string[] as UserRegion[],
        }
      },
    )
  }
  async list(ctx: Context): Promise<Paged<UserData>> {
    const [error, users] = await this.userDAO.fetchAll(ctx, ctx.session.userID)
    if (error) {
      this.logger.error(ctx, `ocorreu um erro ao listar os usuários`, error)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao listar os usuários',
      )
    }

    if (!users.length) return emptyPage<UserData>()

    return {
      total: users.length,
      pages: Math.ceil(users.length / 100),
      elements: users.map((users: UserData) => ({
        ...users,
      })),
    }
  }

  async create(ctx: Context, request: CreateUserRequest): Promise<UserData> {
    return this.transactionalExecutor.exec<UserData>(
      ctx,
      async (txCtx: Context): Promise<UserData> => {
        const useCase = new CreateUserUseCase({
          userDAO: this.userDAO,
          storageProvider: this.storageProvider,
          idGenerator: this.idGeneratorDAO,
        })
        const [error, user] = await useCase.execute(txCtx, {
          email: request.email,
          name: request.name,
          profilePic: request.profilePic,
          regions: request.regions as UserRegion[],
          role: request.role,
        })
        if (error) {
          this.logger.error(txCtx, 'failed to link company and user', error)
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new BadRequestException()
          }
          throw new InternalServerErrorException()
        }
        return user
      },
    )
  }

  async update(ctx: Context, userID: string, request: CreateUserRequest) {
    return this.transactionalExecutor.exec<UserData>(
      ctx,
      async (txCtx: Context): Promise<UserData> => {
        const useCase = new UpdateUserUseCase({
          userDAO: this.userDAO,
          storageProvider: this.storageProvider,
          idGenerator: this.idGeneratorDAO,
        })
        const [error, user] = await useCase.execute(txCtx, {
          id: userID,
          email: request.email,
          name: request.name,
          profilePic: request.profilePic,
          regions: request.regions as UserRegion[],
          role: request.role,
        })
        if (error) {
          this.logger.error(txCtx, 'failed to link company and user', error)
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new BadRequestException()
          }
          throw new InternalServerErrorException()
        }
        return user
      },
    )
  }
}
