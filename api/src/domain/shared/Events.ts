import { Context } from './Context'
import { PromisedResult } from './Result'

export type QueueMessage<T = any> = {
  messageId?: string
  receiptHandle?: string
  body?: T
}

export type ReceiveOptions = {
  maxMessages?: number
  waitTime?: number
}

export interface EventsProducerProvider {
  send<T>(ctx: Context, queue: string, message: T): PromisedResult<void>
  receiveMany?<T>(
    ctx: Context,
    queue: string,
    options?: ReceiveOptions,
  ): PromisedResult<QueueMessage<T>[]>
  deleteMessage?<T>(
    ctx: Context,
    queue: string,
    message: QueueMessage<T>,
  ): PromisedResult<void>
}
