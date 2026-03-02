import { Column, Entity, PrimaryColumn } from 'typeorm'
import { Quote, QuoteType } from '@/domain/Quote'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'dcitacao',
  schema: 'public',
})
export class QuoteEntity extends BaseEntity<Quote> {
  constructor(companyId: string, type: QuoteType, tags: string) {
    super()
    this.companyId = companyId
    this.type = type
    this.tags = tags
  }

  @PrimaryColumn({ name: 'company_id', type: 'uuid', nullable: false })
  readonly companyId: string

  @PrimaryColumn({
    name: 'type',
    type: 'enum',
    enum: QuoteType,
    nullable: false,
  })
  readonly type: QuoteType

  @Column({ name: 'tags', type: 'text', nullable: false })
  readonly tags: string

  get model(): Quote {
    return {
      companyId: this.companyId,
      type: this.type,
      tags: this.tags,
    }
  }

  static fromModel(model: Quote): QuoteEntity {
    return new QuoteEntity(model.companyId, model.type, model.tags)
  }
}
