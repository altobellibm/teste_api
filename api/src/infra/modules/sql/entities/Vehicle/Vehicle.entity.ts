import { Column, Entity, PrimaryColumn } from 'typeorm'

import { Vehicle } from '@/domain/Vehicle'

@Entity({
  name: 'lookveiculo',
  schema: 'public',
})
export class VehicleEntity {
  constructor(id: string, name: string) {
    this.id = id
    this.name = name
  }

  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({
    name: 'nomeveiculo',
    type: 'varchar',
    length: 127,
    nullable: false,
  })
  readonly name: string

  toModel(): Vehicle {
    return { ...this }
  }

  static fromModel(model: Vehicle): VehicleEntity {
    return new VehicleEntity(model.id, model.name)
  }
}
