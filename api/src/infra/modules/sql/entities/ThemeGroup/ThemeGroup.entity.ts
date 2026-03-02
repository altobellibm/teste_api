import { ThemeGroup } from '@/domain/ThemeGroup'
import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm'

@Entity({ name: 'tgrupotema', schema: 'public' })
export class ThemeGroupEntity {
  @PrimaryGeneratedColumn({ name: 'idgrupo', type: 'int4' })
  internalID: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    primary: true,
    nullable: false,
  })
  companyInternalID: number

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  id: string

  @Column({ name: 'nome', type: 'varchar', length: 63, nullable: false })
  name: string

  @Column({ name: 'peso', type: 'float', nullable: true })
  weight: number

  @Column({ name: 'datai', type: 'date', nullable: false })
  startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  endDate: Date

  get model(): ThemeGroup {
    return {
      internalID: this.internalID,
      companyInternalID: this.companyInternalID,
      id: this.id,
      name: this.name,
      weight: this.weight,
      startDate: this.startDate,
      endDate: this.endDate,
    }
  }
}
