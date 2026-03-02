import { Context, EventsProducerProvider, Keys, PromisedResult } from '@/domain'
import {
  ClassificationTestDAO,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'
import { ClassificationTestResultMessage } from '@shared/models'

export class ProcessQueueMessagesUseCase {
  constructor(
    private readonly classificationTestDAO: ClassificationTestDAO,
    private readonly eventsProvider: EventsProducerProvider,
  ) {}

  async execute(ctx: Context): PromisedResult<number> {
    try {
      const normalCount = await this.processQueueMessages(ctx)
      const timeoutCount = await this.processTimeoutTests(ctx)

      return [undefined, normalCount + timeoutCount]
    } catch (error) {
      return [error as Error]
    }
  }

  private async processQueueMessages(ctx: Context): Promise<number> {
    if (!this.eventsProvider.receiveMany) {
      return 0
    }

    try {
      const [error, messages] =
        await this.eventsProvider.receiveMany<ClassificationTestResultMessage>(
          ctx,
          Keys.QueueClassificationTestUpdated,
          { maxMessages: 10, waitTime: 0 },
        )

      if (error) {
        throw new Error(`erro ao receber mensagens da fila: ${error.message}`)
      }

      if (!messages || messages.length === 0) {
        return 0
      }

      let processedCount = 0

      for (const message of messages) {
        if (!message.body?.testID) {
          if (this.eventsProvider.deleteMessage && message.receiptHandle) {
            await this.eventsProvider.deleteMessage(
              ctx,
              Keys.QueueClassificationTestUpdated,
              message,
            )
          }
          continue
        }

        try {
          let status: ClassificationTestStatus
          switch (message.body.status) {
            case 'FINISHED':
              status = ClassificationTestStatus.FINISHED
              break
            case 'ERROR':
              status = ClassificationTestStatus.ERROR
              break
            case 'PROCESSING':
              status = ClassificationTestStatus.PROCESSING
              break
            default:
              if (this.eventsProvider.deleteMessage && message.receiptHandle) {
                await this.eventsProvider.deleteMessage(
                  ctx,
                  Keys.QueueClassificationTestUpdated,
                  message,
                )
              }
              continue
          }

          const [updateError] = await this.classificationTestDAO.updateStatus(
            ctx,
            message.body.testID,
            status,
            message.body.errorMessage,
            message.body.resultFilePath,
          )

          if (updateError) {
            continue
          }

          if (this.eventsProvider.deleteMessage && message.receiptHandle) {
            const [deleteError] = await this.eventsProvider.deleteMessage(
              ctx,
              Keys.QueueClassificationTestUpdated,
              message,
            )
            if (deleteError) {
              console.error(
                `Erro ao deletar mensagem ${message.messageId}:`,
                deleteError,
              )
            }
          } else {
            console.warn(
              `Não foi possível deletar mensagem - receiptHandle ausente`,
            )
          }

          processedCount++
        } catch (error) {
          console.error(
            `Error processing message for test ${message.body.testID}:`,
            error,
          )
        }
      }
      return processedCount
    } catch (error) {
      return 0
    }
  }

  private async processTimeoutTests(ctx: Context): Promise<number> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

      const [error, timeoutTests] =
        await this.classificationTestDAO.fetchTimeoutTests(ctx, oneHourAgo)

      if (error) {
        return 0
      }

      if (!timeoutTests || timeoutTests.length === 0) {
        return 0
      }

      let processedCount = 0

      for (const test of timeoutTests) {
        try {
          const [updateError] = await this.classificationTestDAO.updateStatus(
            ctx,
            test.id,
            ClassificationTestStatus.ERROR,
            'Teste expirou por timeout (1 hora sem atualização)',
          )

          if (updateError) {
            continue
          }

          processedCount++
        } catch (error) {
          console.error(`Error processing timeout test ${test.id}:`, error)
        }
      }

      return processedCount
    } catch (error) {
      return 0
    }
  }
}
