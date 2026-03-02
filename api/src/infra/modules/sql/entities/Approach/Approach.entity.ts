import { Approach } from '@/domain/Approach'
import { Column, Entity, PrimaryColumn } from 'typeorm'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'tabordagem',
  schema: 'public',
})
export class ApproachEntity extends BaseEntity<Approach> {
  @PrimaryColumn({
    name: 'idabordagem',
    type: 'int4',
  })
  readonly internalID: number

  @Column({ name: 'nome', type: 'varchar', length: 127, nullable: false })
  readonly name: string

  @Column({ name: 'peso', type: 'float', nullable: false })
  readonly weight: number

  get model(): Approach {
    return {
      internalID: this.internalID,
      name: this.name,
      weight: this.weight,
    }
  }
}
