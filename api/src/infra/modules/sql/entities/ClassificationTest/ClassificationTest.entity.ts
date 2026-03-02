import {
  ClassificationTest,
  ClassificationTestStage,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm'

@Entity({
  schema: 'control',
  name: 'teste_classificacao',
})
export class ClassificationTestEntity {
  @PrimaryColumn({ type: 'uuid', nullable: false })
  id: string

  @Column({ name: 'dtempresa', type: 'int4', nullable: false })
  companyInternalID: number

  @Column({
    type: 'enum',
    enum: ClassificationTestStatus,
    nullable: false,
    default: ClassificationTestStatus.PENDING,
  })
  status: ClassificationTestStatus

  @Column({
    name: 'iddatasource',
    type: 'int4',
    nullable: false,
  })
  dataSourceID: number

  @Column({ name: 'datai', type: 'date', nullable: false })
  startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: false })
  endDate: Date

  @Column({
    name: 'stages',
    type: 'enum',
    enum: ClassificationTestStage,
    array: true,
    nullable: false,
    default: () =>
      "'{FAVORABILITY,THEME,APPROACH,FORMAT,SPOKESPERSON,CITATION_IN_TITLE,KEY_MESSAGE}'",
  })
  stages: ClassificationTestStage[]

  @Column({ name: 'mensagem_erro', type: 'text', nullable: true })
  errorMessage?: string

  @Column({ name: 'caminho_arquivo_resultado', type: 'text', nullable: true })
  resultFilePath?: string

  @CreateDateColumn({ name: 'datacriacao', type: 'timestamp with time zone' })
  createdAt: Date

  @Column({
    name: 'datafinalizacao',
    type: 'timestamp with time zone',
    nullable: true,
  })
  completedAt?: Date

  get model(): ClassificationTest {
    return {
      id: this.id,
      companyInternalID: this.companyInternalID,
      status: this.status,
      dataSourceID: this.dataSourceID,
      startDate: this.startDate,
      endDate: this.endDate,
      stages: this.stages,
      errorMessage: this.errorMessage,
      resultFilePath: this.resultFilePath,
      createdAt: this.createdAt,
      completedAt: this.completedAt,
    }
  }
}
