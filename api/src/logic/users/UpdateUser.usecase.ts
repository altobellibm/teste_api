import {
  Context,
  InvalidInputError,
  PromisedResult,
  StorageProvider,
} from '@/domain'
import { UserDAO, UserRegion, UserRole, UserStatus } from '@/domain/User'
import { Str } from '@/domain/shared'
import { UserData, UserResponseRole } from '@shared/models'
import { CreateFileInput } from '../CreateFileInput.usecase'
import { IDGenerator } from '../shared'
import { UploadProfilePictureUseCase } from './UploadProfilePicture.usecase'

export type UpdateUserInput = {
  id: string
  email: string
  name: string
  profilePic: CreateFileInput
  regions?: UserRegion[]
  role: UserResponseRole
}

export class UpdateUserUseCase {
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
    input: UpdateUserInput,
  ): PromisedResult<UserData> {
    const { id, email, name, regions, role, profilePic } = input
    const now = new Date()

    const isBase64Image = profilePic.content.startsWith('data:image/')

    if (isBase64Image) {
      const uploadProfilePictureUseCase = new UploadProfilePictureUseCase({
        storageProvider: this.storageProvider,
      })
      const [error] = await uploadProfilePictureUseCase.execute(
        ctx,
        { id, email, name },
        profilePic,
      )
      if (error)
        return [new InvalidInputError('Erro ao salvar imagem de perfil')]
    }
    const splitedMime = profilePic.mime.split('/')

    const [error, userResponse] = await this.userDAO.update(ctx, {
      id,
      email,
      name: Str.from(name).initCap,
      profilePic:
        isBase64Image ?
          `https://${process.env.AWS_PROFILE_PICTURE_BUCKET_NAME}.s3.amazonaws.com/` +
          id +
          '.' +
          splitedMime[splitedMime.length - 1]
        : profilePic.content,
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
