import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  SQSClient,
} from '@aws-sdk/client-sqs'

import {
  Inject,
  Injectable,
  InternalServerErrorException,
  OnModuleDestroy,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { Env } from '@/envs'

import {
  asyncResult,
  Context,
  emptyResult,
  EventsProducerProvider,
  PromisedResult,
  QueueMessage,
  ReceiveOptions,
} from '@/domain'
import { Logger } from '@/domain/shared/Logger'

import { InjectionKeys } from '../injection-keys'

@Injectable()
export class SQSProducerAdapter
  implements EventsProducerProvider, OnModuleDestroy
{
  private readonly client: SQSClient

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
      this.client = new SQSClient({
        region,
        credentials: {
          accessKeyId: accessKey,
          secretAccessKey: secretKey,
        },
      })
      return
    }

    this.client = new SQSClient({
      region,
    })
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }

  async send<T>(ctx: Context, queue: string, message: T): PromisedResult<void> {
    const queueUrl = this.cfgSvc.get<string>(queue) ?? ''
    const command = new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify(message),
      MessageAttributes: {},
      DelaySeconds: 0,
    })

    const [error] = await asyncResult(this.client.send(command))
    if (error) {
      this.logger.error(ctx, 'erro ao enviar mensagem para o SQS', error)
      return [
        new InternalServerErrorException(
          `erro ao enviar mensagem para a fila: ${(error as Error).message}`,
        ),
      ]
    }

    this.logger.info(ctx, `Mensagem enviada com sucesso para fila: ${queue}`)
    return emptyResult
  }

  async receiveMany<T>(
    ctx: Context,
    queue: string,
    options: ReceiveOptions = {},
  ): PromisedResult<QueueMessage<T>[]> {
    const queueUrl = this.cfgSvc.get<string>(queue) ?? ''

    this.logger.info(
      ctx,
      `Tentando receber mensagens da fila: ${queue} (URL: ${queueUrl})`,
    )

    const command = new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: options.maxMessages || 10,
      WaitTimeSeconds: options.waitTime || 1,
      AttributeNames: ['All'],
      MessageAttributeNames: ['All'],
    })

    const [error, result] = await asyncResult(this.client.send(command))
    if (error) {
      this.logger.error(ctx, 'erro ao receber mensagens do SQS', error)
      return [
        new InternalServerErrorException(
          `erro ao receber mensagens da fila: ${(error as Error).message}`,
        ),
      ]
    }

    if (!result.Messages || result.Messages.length === 0) {
      this.logger.info(ctx, 'Nenhuma mensagem encontrada na fila')
      return [undefined, []]
    }

    const messages: QueueMessage<T>[] = result.Messages.map((msg) => {
      let parsedBody: T | undefined
      try {
        parsedBody = msg.Body ? JSON.parse(msg.Body) : undefined
      } catch (parseError) {
        this.logger.error(
          ctx,
          'Erro ao fazer parse do body da mensagem',
          parseError,
        )
        parsedBody = undefined
      }

      return {
        messageId: msg.MessageId,
        receiptHandle: msg.ReceiptHandle,
        body: parsedBody,
      }
    })

    this.logger.info(
      ctx,
      `Processadas ${messages.length} mensagens da fila: ${queue}`,
    )
    return [undefined, messages]
  }

  async deleteMessage<T>(
    ctx: Context,
    queue: string,
    message: QueueMessage<T>,
  ): PromisedResult<void> {
    if (!message.receiptHandle) {
      return [new Error('Receipt handle is required to delete message')]
    }

    const queueUrl = this.cfgSvc.get<string>(queue) ?? ''

    const command = new DeleteMessageCommand({
      QueueUrl: queueUrl,
      ReceiptHandle: message.receiptHandle,
    })

    const [error] = await asyncResult(this.client.send(command))
    if (error) {
      this.logger.error(ctx, 'erro ao deletar mensagem do SQS', error)
      return [
        new InternalServerErrorException(
          `erro ao deletar mensagem da fila: ${(error as Error).message}`,
        ),
      ]
    }

    return emptyResult
  }
}
