import { Column, Entity, PrimaryColumn } from 'typeorm'

import { PromptRule, PromptType, RuleType } from '@/domain/PromptRule'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'prompt_rules',
  schema: 'control',
})
export class PromptRuleEntity extends BaseEntity<PromptRule> {
  @PrimaryColumn({
    name: 'company_id',
    type: 'uuid',
    nullable: false,
  })
  readonly companyID: string

  @PrimaryColumn({
    name: 'prompt_type',
    type: 'enum',
    enum: PromptType,
    nullable: false,
  })
  readonly promptType: PromptType

  @PrimaryColumn({
    name: 'iddatasource',
    type: 'int4',
    nullable: false,
  })
  readonly dataSourceID: number

  @PrimaryColumn({
    name: 'rule_index',
    type: 'int4',
    nullable: false,
  })
  readonly ruleIndex: number

  @PrimaryColumn({
    name: 'rule_type',
    type: 'enum',
    enum: RuleType,
    nullable: false,
  })
  readonly ruleType: RuleType

  @Column({
    name: 'rule_text',
    type: 'text',
    nullable: false,
  })
  readonly ruleText: string

  @Column({
    name: 'datai',
    type: 'date',
    nullable: false,
    default: () => 'CURRENT_DATE',
  })
  readonly startDate: Date

  @Column({
    name: 'dataf',
    type: 'date',
    nullable: true,
  })
  readonly endDate?: Date

  get model(): PromptRule {
    return {
      companyID: this.companyID,
      promptType: this.promptType,
      dataSourceID: this.dataSourceID,
      ruleIndex: this.ruleIndex,
      ruleText: this.ruleText,
      ruleType: this.ruleType,
      startDate: this.startDate,
      endDate: this.endDate,
    }
  }
}
