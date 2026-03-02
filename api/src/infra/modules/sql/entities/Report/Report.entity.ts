import { Entity, PrimaryColumn, Column } from 'typeorm'

import { ReportStatus } from '@shared/models'

import { Report, ReportMonitoringType, ReportType } from '@/domain/Report'

@Entity({
  schema: 'control',
  name: 'reports',
})
export class ReportEntity {
  @PrimaryColumn({ type: 'uuid', nullable: false })
  id: string

  @Column({ name: 'company_id', type: 'uuid', nullable: false })
  companyID: string

  @Column({ type: 'varchar', length: 127, nullable: false })
  name: string

  @Column({ type: 'enum', enum: ReportType, nullable: false })
  type: ReportType

  @Column({
    name: 'monitoring_type',
    type: 'enum',
    enum: ReportMonitoringType,
    nullable: false,
  })
  monitoringType: ReportMonitoringType

  @Column({ type: 'enum', enum: ReportStatus, nullable: false })
  status: ReportStatus

  @Column({ name: 'start_date', type: 'date', nullable: false })
  startDate: Date

  @Column({ name: 'file_path', type: 'text', nullable: false })
  filePath: string

  get model(): Report {
    return { ...this }
  }
}
