import { Column, Entity, PrimaryColumn } from 'typeorm'

import { Prompt, PromptType } from '@/domain/Prompt'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'prompts',
  schema: 'control',
})
export class PromptEntity extends BaseEntity<Prompt> {
  @PrimaryColumn({
    name: 'prompt_id',
    type: 'smallint',
    nullable: false,
  })
  readonly promptID: number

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

  @Column({
    name: 'temperature',
    type: 'float8',
    nullable: false,
    default: 0,
  })
  readonly temperature: number

  @Column({
    name: 'header',
    type: 'text',
    nullable: false,
  })
  readonly header: string

  @Column({
    name: 'output_template',
    type: 'varchar',
    length: 90,
    nullable: false,
  })
  readonly outputTemplate: string

  @Column({
    name: 'extra_header',
    type: 'text',
    nullable: true,
  })
  readonly extraHeader?: string

  @Column({
    name: 'system_message',
    type: 'text',
    nullable: true,
  })
  readonly systemMessage?: string

  get model(): Prompt {
    return {
      promptID: this.promptID,
      companyID: this.companyID,
      promptType: this.promptType,
      dataSourceID: this.dataSourceID,
      temperature: this.temperature,
      header: this.header,
      outputTemplate: this.outputTemplate,
      extraHeader: this.extraHeader,
      systemMessage: this.systemMessage,
    }
  }
}
