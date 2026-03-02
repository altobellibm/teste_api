import { Polarity } from '@/domain/Polarity'
import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({
  name: 'dpolaridade',
  schema: 'public',
})
export class PolarityEntity {
  constructor(id: number, value: string, weight: number) {
    this.id = id
    this.value = value
    this.weight = weight
  }

  @PrimaryColumn({ name: 'idpolaridade', type: 'int4', nullable: false })
  readonly id: number

  @Column({ name: 'polaridade', type: 'varchar', length: 127, nullable: false })
  readonly value: string

  @Column({ name: 'peso', type: 'double precision', nullable: false })
  readonly weight: number

  toModel(): Polarity {
    return { ...this }
  }

  static fromModel(model: Polarity): PolarityEntity {
    return new PolarityEntity(model.id, model.value, model.weight)
  }
}
