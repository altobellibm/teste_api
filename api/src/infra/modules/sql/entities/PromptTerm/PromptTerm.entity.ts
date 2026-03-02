import { Entity, PrimaryColumn } from 'typeorm'

import { PromptTerm, TermType, TermCategory } from '@/domain/PromptTerm'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'prompt_terms',
  schema: 'control',
})
export class PromptTermEntity extends BaseEntity<PromptTerm> {
  @PrimaryColumn({
    name: 'company_id',
    type: 'uuid',
    nullable: false,
  })
  readonly companyID: string

  @PrimaryColumn({
    name: 'term_type',
    type: 'enum',
    enum: TermType,
    nullable: false,
  })
  readonly termType: TermType

  @PrimaryColumn({
    name: 'term',
    type: 'varchar',
    length: 127,
    nullable: false,
  })
  readonly term: string

  @PrimaryColumn({
    name: 'term_category',
    type: 'enum',
    enum: TermCategory,
    nullable: false,
  })
  readonly termCategory: TermCategory

  @PrimaryColumn({
    name: 'iddatasource',
    type: 'int4',
    nullable: false,
  })
  readonly dataSourceID: number

  get model(): PromptTerm {
    return {
      companyID: this.companyID,
      termType: this.termType,
      term: this.term,
      termCategory: this.termCategory,
      dataSourceID: this.dataSourceID,
    }
  }
}
