import { CenaUltraFilters } from '@/domain/CenaUltraFilters'
import { Entity, Column, PrimaryColumn } from 'typeorm'

@Entity({ name: 'icena_ultra_filtros', schema: 'control' })
export class CenaUltraFiltersEntity {
  @PrimaryColumn({ name: 'canal', type: 'text', nullable: false })
  channel: string

  @Column({ name: 'min_curtidas', type: 'integer', nullable: false })
  minLikes: number

  @Column({ name: 'min_comentarios', type: 'integer', nullable: false })
  minComments: number

  @Column({ name: 'min_compartilhamentos', type: 'integer', nullable: false })
  minShares: number

  get model(): CenaUltraFilters {
    return {
      channel: this.channel,
      minLikes: this.minLikes,
      minComments: this.minComments,
      minShares: this.minShares,
    }
  }
}
