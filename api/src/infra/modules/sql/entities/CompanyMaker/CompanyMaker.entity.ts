import { CompanyMaker } from '@/domain/CompanyMaker'
import { Column, PrimaryColumn, Entity } from 'typeorm'

@Entity({
  name: 'lookup_maker',
  schema: 'control',
})
export class CompanyMakerEntity {
  @PrimaryColumn({ name: 'company_id', type: 'uuid', nullable: false })
  readonly companyID: string

  @Column({
    name: 'company_id_dw',
    type: 'integer',
    unique: true,
    nullable: false,
  })
  readonly companyInternalID: number

  @Column({ name: 'collection_to_build_id', type: 'text', nullable: true })
  readonly collectionID?: string

  @Column({ name: 'tier', type: 'varchar', length: 7, nullable: false })
  readonly tier: string

  @Column({ name: 'monitoring_type_monthly', type: 'boolean', nullable: false })
  readonly hasMonthlyMonitoring: boolean

  @Column({ name: 'monitoring_type_daily', type: 'boolean', nullable: false })
  readonly hasDailyMonitoring: boolean

  @Column({ name: 'source_type_press', type: 'boolean', nullable: false })
  readonly hasPressSource: boolean

  @Column({ name: 'source_type_network', type: 'boolean', nullable: false })
  readonly hasNetworkSource: boolean

  @Column({ name: 'request_at', type: 'timestamp', nullable: false })
  readonly requestAt: string

  get model(): CompanyMaker {
    return {
      companyID: this.companyID,
      companyInternalID: this.companyInternalID,
      collectionID: this.collectionID,
      hasMonthlyMonitoring: this.hasMonthlyMonitoring,
      hasDailyMonitoring: this.hasDailyMonitoring,
      tier: this.tier,
      hasPressSource: this.hasPressSource,
      hasNetworkSource: this.hasNetworkSource,
      requestAt: this.requestAt,
    }
  }
}
