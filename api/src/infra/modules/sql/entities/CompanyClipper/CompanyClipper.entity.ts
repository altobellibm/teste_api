import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { CompanyClipper } from '@/domain/CompanyClipper'

import { BaseEntity } from '../BaseEntity'
import { ClipperEntity } from '../Clipper/Clipper.entity'

@Entity({
  name: 'company_clippers',
  schema: 'control',
})
export class CompanyClipperEntity extends BaseEntity<CompanyClipper> {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({ name: 'company_id', type: 'uuid', nullable: false })
  readonly companyID: string

  @Column({ name: 'clipper_id', type: 'uuid', nullable: false })
  readonly clipperID: string

  @ManyToOne(() => ClipperEntity, { eager: true })
  @JoinColumn([{ name: 'clipper_id', referencedColumnName: 'id' }])
  readonly clipper: ClipperEntity

  @Column({
    name: 'company_acronym',
    type: 'varchar',
    length: 127,
    nullable: false,
  })
  readonly acronym: string

  @Column({ name: 'api_key', type: 'varchar', length: 551, nullable: true })
  readonly apiKey?: string

  @Column({ name: 'url_fix', type: 'text', nullable: true })
  readonly url?: string

  @Column({ name: 'brand_monitoring_only', type: 'boolean', nullable: true })
  readonly brandMonitoringOnly: boolean

  get model(): CompanyClipper {
    return {
      id: this.id,
      companyID: this.companyID,
      clipperID: this.clipperID,
      acronym: this.acronym,
      apiKey: this.apiKey,
      url: this.url,
      brandMonitoringOnly: this.brandMonitoringOnly,

      clipper: this.clipper.model,
    }
  }
}
