import { Entity, PrimaryColumn, Column } from 'typeorm'
import { Justification, PromptTypeEnum } from '@/domain/Justification'

@Entity({ name: 'justification', schema: 'public' })
export class JustificationEntity {
  @PrimaryColumn({ name: 'idempresa', type: 'int4' })
  companyInternalID: number

  @PrimaryColumn({ name: 'idpost', type: 'uuid' })
  postID: string

  @PrimaryColumn({ name: 'prompt_type', type: 'enum', enum: PromptTypeEnum })
  promptType: PromptTypeEnum

  @Column({ name: 'justification', type: 'text' })
  justification: string

  get model(): Justification {
    return {
      companyInternalID: this.companyInternalID,
      postID: this.postID,
      promptType: this.promptType,
      justification: this.justification,
    }
  }
}
