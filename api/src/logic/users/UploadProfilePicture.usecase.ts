import {
  Context,
  Keys,
  PromisedResult,
  StgAddInput,
  StorageProvider,
} from '@/domain'
import { UserData } from '@shared/models'
import { CreateFileInput } from '../CreateFileInput.usecase'

export class UploadProfilePictureUseCase {
  private readonly storageProvider: StorageProvider
  constructor(constructor: { storageProvider: StorageProvider }) {
    this.storageProvider = constructor.storageProvider
  }
  async execute(
    ctx: Context,
    user: UserData,
    profilePic: CreateFileInput,
  ): PromisedResult<void> {
    let base64Content = profilePic.content
    if (base64Content.startsWith('data:image/')) {
      base64Content = base64Content.split(',')[1]
    }

    const contentBuffer = Buffer.from(base64Content, 'base64')
    const bufferSize = contentBuffer.length
    const [storageError] = await this.addToStorage(
      ctx,
      user,
      contentBuffer,
      profilePic.mime,
      bufferSize,
    )
    if (storageError) return [storageError]
    return [undefined, undefined]
  }
  private async addToStorage(
    ctx: Context,
    user: UserData,
    fileContent: Buffer,
    mime: string,
    size: number,
  ) {
    const storageAddInput = {
      container: Keys.ProfilePicBucketName,
      companyID: '',
      fileID: user.id + '.' + mime.split('/')[1],
      fileName: user.name,
      fileContent,
      mime,
      size,
    } as StgAddInput

    return this.storageProvider.add(ctx, storageAddInput)
  }
}
