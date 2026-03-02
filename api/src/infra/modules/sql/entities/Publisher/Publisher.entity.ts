import { Publisher } from '@/domain/Publisher'
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity({
  name: 'tpublicador',
  schema: 'public',
})
export class PublisherEntity {
  @PrimaryGeneratedColumn({ name: 'idpublicador', type: 'int4' })
  readonly internalID: number

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  readonly id: string

  @Column({ name: 'idempresa', type: 'int4', nullable: false })
  readonly companyInternalID: number

  @Column({ name: 'datai', type: 'date', nullable: false })
  readonly startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  readonly endDate?: Date

  @Column({ name: 'tipo', type: 'varchar', length: 127, nullable: false })
  readonly type: string

  @Column({ name: 'peso', type: 'float8', nullable: false })
  readonly weight: number

  @Column({ name: 'range1', type: 'int4', nullable: true })
  readonly rangeOne: number

  @Column({ name: 'range2', type: 'int4', nullable: true })
  readonly rangeTwo: number

  toModel(): Publisher {
    return { ...this }
  }
}
