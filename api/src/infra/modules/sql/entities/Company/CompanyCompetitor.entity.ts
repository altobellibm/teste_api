import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { CompanyCompetitor } from '@/domain/Company'

import { BaseEntity } from '../BaseEntity'

import { CompanyEntity } from './Company.entity'

@Entity({
  name: 'dconcorrente',
  schema: 'public',
})
export class CompanyCompetitorEntity extends BaseEntity<CompanyCompetitor> {
  @PrimaryColumn({ name: 'idempresa', type: 'int4', nullable: false })
  readonly companyInternalID: number

  @PrimaryColumn({ name: 'idconcorrente', type: 'int4', nullable: false })
  readonly competitorInternalID: number

  @ManyToOne(() => CompanyEntity, { eager: true })
  @JoinColumn([{ name: 'idempresa', referencedColumnName: 'internalID' }])
  readonly company: CompanyEntity

  @ManyToOne(() => CompanyEntity, { eager: true })
  @JoinColumn([{ name: 'idconcorrente', referencedColumnName: 'internalID' }])
  readonly competitor: CompanyEntity

  get model(): CompanyCompetitor {
    return {
      companyInternalID: this.companyInternalID,
      competitorInternalID: this.competitorInternalID,
      company: this.company.model,
      competitor: this.competitor.model,
    }
  }
}
