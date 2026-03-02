import { Column, Entity, PrimaryColumn } from 'typeorm'

import { DataSource } from '@/domain/DataSource'
import { BaseEntity } from '../BaseEntity'

@Entity({ name: 'tdatasource', schema: 'public' })
export class DataSourceEntity extends BaseEntity<DataSource> {
  @PrimaryColumn({ name: 'iddatasource', type: 'int4', nullable: false })
  id: number

  @Column({ name: 'nome', type: 'varchar', length: 63, nullable: false })
  name: string

  @Column({ name: 'peso', type: 'double precision', nullable: true })
  weight?: number

  get model(): DataSource {
    return { ...this }
  }
}
