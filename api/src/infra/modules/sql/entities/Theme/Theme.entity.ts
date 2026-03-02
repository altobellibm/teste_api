import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Theme } from '@/domain/Theme'
import { BrandEntity } from '../Brand/Brand.entity'
import { ThemeGroupEntity } from '../ThemeGroup/ThemeGroup.entity'

@Entity({ name: 'demptema', schema: 'public' })
export class ThemeEntity {
  @PrimaryGeneratedColumn({ name: 'idtema', type: 'int4' })
  readonly internalID: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
    primary: true,
  })
  readonly companyInternalID: number

  @PrimaryColumn({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  readonly id: string

  @Column({ name: 'idmarca', type: 'int4', nullable: false })
  readonly brandInternalID: number

  @Column({ name: 'grupotema', type: 'int4', nullable: false })
  readonly themeGroupInternalID: number

  @Column({ name: 'idtemapai', type: 'int4', nullable: true })
  readonly fatherInternalID?: number

  @Column({ name: 'tema', type: 'varchar', length: 127, nullable: false })
  readonly value: string

  @Column({ name: 'terms', type: 'text', nullable: true })
  readonly terms?: string

  @Column({
    name: 'is_strict_deterministic',
    type: 'boolean',
    nullable: true,
    default: false,
  })
  readonly isStrictDeterministic?: boolean

  @Column({ name: 'premissasdeteccao', type: 'text', nullable: true })
  readonly detectionPremises?: string

  @Column({ name: 'premissasnaodeteccao', type: 'text', nullable: true })
  readonly nonDetectionPremises?: string

  @Column({ name: 'datai', type: 'date', nullable: false })
  readonly startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  readonly endDate: Date

  @ManyToOne(() => BrandEntity, { eager: true })
  @JoinColumn([
    { name: 'idmarca', referencedColumnName: 'internalID' },
    { name: 'idempresa', referencedColumnName: 'companyInternalID' },
  ])
  readonly brand: BrandEntity

  @ManyToOne(() => ThemeGroupEntity, { eager: true })
  @JoinColumn([
    { name: 'grupotema', referencedColumnName: 'internalID' },
    { name: 'idempresa', referencedColumnName: 'companyInternalID' },
  ])
  readonly group: ThemeGroupEntity

  @ManyToOne(() => ThemeEntity, { eager: false })
  @JoinColumn([
    { name: 'idtemapai', referencedColumnName: 'internalID' },
    { name: 'idempresa', referencedColumnName: 'companyInternalID' },
  ])
  readonly father?: ThemeEntity

  get model(): Theme {
    return {
      internalID: this.internalID,
      companyInternalID: this.companyInternalID,
      id: this.id,
      value: this.value,
      terms: this.terms,
      isStrictDeterministic: this.isStrictDeterministic || false,
      detectionPremises: this.detectionPremises,
      nonDetectionPremises: this.nonDetectionPremises,
      startDate: this.startDate,
      endDate: this.endDate,
      brandInternalID: this.brandInternalID,
      themeGroupInternalID: this.themeGroupInternalID,
      fatherInternalID: this.fatherInternalID,

      brand: this.brand?.model,
      group: this.group?.model,
      father: this.father?.model,
    } as Theme
  }
}
