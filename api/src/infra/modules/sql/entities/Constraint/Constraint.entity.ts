import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm'

import { Constraint, ConstraintOperation } from '@/domain/Constraint'

@Entity({
  name: 'tconstraint',
  schema: 'public',
})
export class ConstraintEntity {
  @PrimaryGeneratedColumn({
    name: 'idconstraint',
    type: 'int4',
  })
  readonly internalID: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
  })
  readonly companyInternalID: number

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  readonly id: string

  @Column({ name: 'datai', type: 'date', nullable: false })
  readonly startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  readonly endDate?: Date

  @Column({ name: 'predicado', type: 'varchar', length: 255, nullable: false })
  readonly predicate: string

  @Column({
    name: 'operacao',
    type: 'varchar',
    length: 31,
    enum: ConstraintOperation,
    nullable: false,
  })
  readonly operation: ConstraintOperation

  @Column({ name: 'valorop', type: 'varchar', length: 255, nullable: true })
  readonly operationValue?: string

  @Column({ name: 'pj', type: 'bool', nullable: false })
  readonly pj: boolean

  @Column({ name: 'score_cena', type: 'bool', nullable: false })
  readonly scoreCena: boolean

  @Column({ name: 'variacoes', type: 'text', nullable: true })
  readonly variations?: string

  get model(): Constraint {
    return {
      id: this.id,
      internalID: this.internalID,
      companyInternalID: this.companyInternalID,
      startDate: this.startDate,
      endDate: this.endDate,
      predicate: this.predicate,
      operation: this.operation,
      operationValue: this.operationValue,
      pj: this.pj,
      scoreCena: this.scoreCena,
      variations: this.variations,
    }
  }
}
