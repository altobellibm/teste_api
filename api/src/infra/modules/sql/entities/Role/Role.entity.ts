import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { Role } from '@/domain/Role'
import { DataSourceEntity } from '../DataSource'

@Entity({
  name: 'tpapel',
  schema: 'public',
})
export class RoleEntity {
  constructor(id: number, name: string, weight: number, dataSourceID: number) {
    this.id = id
    this.name = name
    this.weight = weight
    this.dataSourceID = dataSourceID
  }

  @PrimaryColumn({ name: 'idpapel', type: 'int4', nullable: false })
  readonly id: number

  @Column({ name: 'nome', type: 'varchar', length: 127, nullable: false })
  readonly name: string

  @Column({ name: 'peso', type: 'float8', nullable: false })
  readonly weight: number

  @Column({ name: 'iddatasource', type: 'int2', nullable: false })
  dataSourceID: number

  @ManyToOne(() => DataSourceEntity, { eager: true })
  @JoinColumn([{ name: 'iddatasource', referencedColumnName: 'id' }])
  dataSource: DataSourceEntity | null

  toModel(): Role {
    return { ...this }
  }

  static fromModel(model: Role): RoleEntity {
    return new RoleEntity(
      model.id,
      model.name,
      model.weight,
      model.dataSourceID,
    )
  }
}
