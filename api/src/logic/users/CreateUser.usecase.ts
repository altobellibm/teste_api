import {
  Context,
  Errors,
  InvalidInputError,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { UserDAO, UserRegion, UserRole, UserStatus } from '@/domain/User'
import { StorageProvider, Str } from '@/domain/shared'
import { UserData, UserResponseRole } from '@shared/models'
import { CreateFileInput } from '../CreateFileInput.usecase'
import { IDGenerator } from '../shared'
import { UploadProfilePictureUseCase } from './UploadProfilePicture.usecase'

export type CreateUserInput = {
  email: string
  name: string
  profilePic: CreateFileInput
  regions?: UserRegion[]
  role: UserResponseRole
}

export class CreateUserUseCase {
  private readonly idGenerator: IDGenerator
  private readonly storageProvider: StorageProvider
  private readonly userDAO: UserDAO
  constructor(constructor: {
    idGenerator: IDGenerator
    storageProvider: StorageProvider
    userDAO: UserDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.storageProvider = constructor.storageProvider
    this.userDAO = constructor.userDAO
  }

  async execute(
    ctx: Context,
    input: CreateUserInput,
  ): PromisedResult<UserData> {
    const { email, name, regions, role } = input
    const now = new Date()

    const [findExistingError, user] = await this.userDAO.fetchOne(ctx, {
      email: email,
    })
    if (findExistingError) {
      if (!Errors.matchError(findExistingError, ResourceNotFoundError)) {
        return [findExistingError]
      }
    }
    if (user) {
      return [new InvalidInputError('Usuário já cadastrado')]
    }

    const id = this.idGenerator.deterministic([email, name, regions, role, now])

    if (input.profilePic.content.length) {
      const uploadProfilePictureUseCase = new UploadProfilePictureUseCase({
        storageProvider: this.storageProvider,
      })
      const [error] = await uploadProfilePictureUseCase.execute(
        ctx,
        { id, email, name },
        input.profilePic,
      )
      if (error)
        return [new InvalidInputError('Erro ao salvar imagem de perfil')]
    }
    const splitedMime = input.profilePic.mime.split('/')

    const [error, userResponse] = await this.userDAO.save(ctx, {
      id,
      email,
      name: Str.from(name).initCap,
      profilePic:
        `https://${process.env.AWS_PROFILE_PICTURE_BUCKET_NAME}.s3.amazonaws.com/` +
        id +
        '.' +
        splitedMime[splitedMime.length - 1],
      regions,
      role: role as string as UserRole,
      status: UserStatus.Created,
      createdAt: now,
    })
    if (error) return [error]
    return [
      undefined,
      {
        id: userResponse.id,
        email: userResponse.email,
        name: userResponse.name,
      },
    ]
  }
}
