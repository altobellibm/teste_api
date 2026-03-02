import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { Clipper } from '@/domain/Clipper'

import { DataSourceEntity } from '../DataSource'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'clippers',
  schema: 'control',
})
export class ClipperEntity extends BaseEntity<Clipper> {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({ name: 'name', type: 'uuid', nullable: false })
  readonly name: string

  @Column({ name: 'datasource_id', type: 'int4', nullable: false })
  readonly dataSourceID: number

  @ManyToOne(() => DataSourceEntity, { eager: true })
  @JoinColumn([{ name: 'datasource_id', referencedColumnName: 'id' }])
  readonly dataSource: DataSourceEntity

  @Column({ name: 'setup_path', type: 'text', nullable: false })
  readonly setupPath: string

  get model(): Clipper {
    return {
      id: this.id,
      dataSource: this.dataSource.model,
      name: this.name,
      setupPath: this.setupPath,
    }
  }
}
