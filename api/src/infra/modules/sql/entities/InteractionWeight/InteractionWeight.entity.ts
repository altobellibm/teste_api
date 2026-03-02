import { InteractionWeight } from '@/domain/InteractionWeight'
import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({ name: 'pesos_interacao', schema: 'public' })
export class InteractionWeightEntity {
  @PrimaryColumn({ name: 'rede', type: 'text', nullable: false })
  network: string

  @PrimaryColumn({ name: 'interacao', type: 'text', nullable: false })
  interaction: string

  @Column({ name: 'peso', type: 'numeric', nullable: false })
  weight: number

  get model(): InteractionWeight {
    return {
      network: this.network,
      interaction: this.interaction,
      weight: this.weight,
    }
  }
}
