import { SetMetadata } from '@nestjs/common'

export const EventConsumerMetadataKey = 'event-consumer'
export const EventMessageTypeMetadataKey = 'event-consumer-message-type'

export function EventConsumer<T>(
  queue: string,
  messageType: new () => T,
): MethodDecorator {
  return (target, propertyKey, descriptor) => {
    SetMetadata(EventConsumerMetadataKey, queue)(
      target,
      propertyKey,
      descriptor,
    )
    SetMetadata(EventMessageTypeMetadataKey, messageType)(
      target,
      propertyKey,
      descriptor,
    )
  }
}
