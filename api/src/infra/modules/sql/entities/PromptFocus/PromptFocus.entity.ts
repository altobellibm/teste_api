import { Entity, PrimaryColumn } from 'typeorm'

import { PromptFocus, FocusCategory } from '@/domain/PromptFocus'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'prompt_focus',
  schema: 'control',
})
export class PromptFocusEntity extends BaseEntity<PromptFocus> {
  @PrimaryColumn({
    name: 'company_id',
    type: 'uuid',
    nullable: false,
  })
  readonly companyID: string

  @PrimaryColumn({
    name: 'focus',
    type: 'varchar',
    length: 127,
    nullable: false,
  })
  readonly focus: string

  @PrimaryColumn({
    name: 'focus_category',
    type: 'enum',
    enum: FocusCategory,
    nullable: false,
  })
  readonly focusCategory: FocusCategory

  @PrimaryColumn({
    name: 'datasource_id',
    type: 'integer',
    nullable: false,
  })
  readonly dataSourceID: number

  get model(): PromptFocus {
    return {
      companyID: this.companyID,
      focus: this.focus,
      focusCategory: this.focusCategory,
      dataSourceID: this.dataSourceID,
    }
  }
}
