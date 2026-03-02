import { PostKeyMessage } from '@/domain/PostKeyMessage'
import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'
import { KeyMessageEntity } from '../KeyMessage'
import { BaseEntity } from '../BaseEntity'

@Entity({ name: 'cpostcommensagemchave', schema: 'public' })
export class PostKeyMessageEntity extends BaseEntity<PostKeyMessage> {
  @PrimaryColumn({
    name: 'idmensagem',
    type: 'int4',
    nullable: false,
  })
  messageOrder: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
  })
  companyInternalID: number

  @PrimaryColumn({
    name: 'idpost',
    type: 'uuid',
    nullable: false,
  })
  postID: string

  @ManyToOne(() => KeyMessageEntity, { eager: false, cascade: false })
  @JoinColumn([
    { name: 'idempresa', referencedColumnName: 'companyInternalID' },
    { name: 'idmensagem', referencedColumnName: 'messageOrder' },
  ])
  keyMessage?: KeyMessageEntity

  get model(): PostKeyMessage {
    return {
      messageOrder: this.messageOrder,
      companyInternalID: this.companyInternalID,
      postID: this.postID,
      keyMessage: this.keyMessage?.model ?? undefined,
    }
  }
}
