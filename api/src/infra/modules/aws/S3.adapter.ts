import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { Env } from '@/envs'

import { extractFileNameFromUrl } from '@/infra/utils'

import {
  asyncResult,
  Context,
  emptyResult,
  PromisedResult,
  ResourceNotFoundError,
  StgAddInput,
  StgGetUrlInput,
  StorageProvider,
  UnknownError,
} from '@/domain'
import { Logger } from '@/domain/shared/Logger'

import { InjectionKeys } from '../injection-keys'

@Injectable()
export class S3Adapter implements StorageProvider, OnModuleDestroy {
  private readonly client: S3Client
  private readonly deafultExpiresInSeconds = 60
  constructor(
    private readonly cfgSvc: ConfigService,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
  ) {
    const region = cfgSvc.get<string>(Env.AWS_REGION) ?? ''
    const nodeEnv = cfgSvc.get<string>(Env.NODE_ENV) ?? ''
    const accessKey = cfgSvc.get<string>(Env.AWS_ACCESS_KEY) ?? ''
    const secretKey = cfgSvc.get<string>(Env.AWS_SECRET_ACCESS_KEY) ?? ''

    if (nodeEnv === 'local') {
      this.client = new S3Client({
        region,
        credentials: {
          accessKeyId: accessKey,
          secretAccessKey: secretKey,
        },
      })
      return
    }

    this.client = new S3Client({
      region,
    })
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }

  async add(ctx: Context, input: StgAddInput): PromisedResult<void> {
    const key =
      !input.companyID ? input.fileID : `${input.companyID}/${input.fileName}`

    const request = new PutObjectCommand({
      Bucket: this.cfgSvc.get<string>(input.container) ?? '',
      Key: key,
      Body: input.fileContent,
      ContentType: input.mime,
      ContentLength: input.size,
    })
    const [error] = await asyncResult(this.client.send(request))
    if (error) {
      this.logger.error(ctx, 'erro ao fazer upload para o S3', error)
      return [new UnknownError('ocorreu um erro ao fazer upload do arquivo!')]
    }
    return emptyResult
  }

  async get(ctx: Context, url: string): PromisedResult<Buffer> {
    const [bucket, key] = url.split('.s3.amazonaws.com/')

    const command = new GetObjectCommand({
      Bucket: bucket.replace('https://', ''),
      Key: key,
    })

    const [error, result] = await asyncResult(this.client.send(command))
    if (error) {
      this.logger.error(ctx, 'erro ao carregar o arquivo da S3', error)
      return [new UnknownError(`erro ao carregar o arquivo: ${error.message}`)]
    }
    if (!result.Body) {
      return [new ResourceNotFoundError()]
    }
    const [parseError, body] = await asyncResult(
      result.Body.transformToByteArray(),
    )
    if (parseError) {
      this.logger.error(
        ctx,
        'ocorreu um erro ao converter arquivo em byte[]',
        parseError,
      )
      return [new UnknownError('ocorreu um erro ao converter arquivo')]
    }
    return [undefined, Buffer.from(body)]
  }

  public async getURL(
    ctx: Context,
    input: StgGetUrlInput,
  ): PromisedResult<string> {
    const command = new GetObjectCommand({
      Bucket: this.cfgSvc.get<string>(input.container) ?? '',
      Key: input.key,
    })

    const [error, signedUrl] = await asyncResult(
      getSignedUrl(this.client as any, command, {
        expiresIn:
          this.cfgSvc.get<number>(input.expires) ??
          this.deafultExpiresInSeconds,
      }),
    )

    if (error) {
      this.logger.error(
        ctx,
        'erro ao gerar url assinada do arquivo do S3',
        error,
      )

      return [
        new UnknownError(`erro ao gerar url do arquivo: ${error.message}`),
      ]
    }

    if (!signedUrl) {
      this.logger.error(ctx, `url do ${input.key} não gerada`)
      return [
        new ResourceNotFoundError(
          `url do arquivo ${extractFileNameFromUrl(input.key)} não gerada`,
        ),
      ]
    }

    return [undefined, signedUrl]
  }

  async deleteMany(ctx: Context, urls: string[]): PromisedResult<void> {
    let bucket: string | null = null
    const objectsToDelete: { Key: string }[] = []

    for (const url of urls) {
      if (!url) continue

      const parts = url.split('.s3.amazonaws.com/')

      if (parts.length < 2 || !parts[0] || !parts[1]) {
        this.logger.info(
          ctx,
          `URL inválida ou mal formada foi ignorada: ${url}`,
        )
        continue
      }

      const bucketName = parts[0].replace('https://', '')
      const key = parts[1]

      if (!bucket) {
        bucket = bucketName
      }

      if (bucket !== bucketName) {
        this.logger.error(
          ctx,
          'Tentativa de deletar objetos de múltiplos buckets em uma única chamada',
        )
        return [
          new UnknownError(
            'Não é permitido deletar objetos de múltiplos buckets na mesma operação.',
          ),
        ]
      }

      if (key.trim() !== '') {
        objectsToDelete.push({ Key: key.trim() })
      }
    }

    if (!bucket || objectsToDelete.length === 0) {
      if (!bucket) {
        this.logger.error(
          ctx,
          'Nenhuma URL válida fornecida para determinar o bucket de origem.',
        )
        return [
          new UnknownError(
            'Não foi possível determinar o bucket a partir das URLs fornecidas.',
          ),
        ]
      }

      return emptyResult
    }

    const command = new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: objectsToDelete,
        Quiet: false,
      },
    })

    const [error] = await asyncResult(this.client.send(command))

    if (error) {
      this.logger.error(
        ctx,
        'Ocorreu um erro ao deletar o lote de objetos no S3',
      )
      return [
        new UnknownError(
          `Ocorreu um erro ao deletar objetos: ${error.message}`,
        ),
      ]
    }

    return emptyResult
  }
}
