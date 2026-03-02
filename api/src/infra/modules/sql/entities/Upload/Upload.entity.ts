import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm'

import { PostgreSQLInterval, Upload, UploadStatus } from '@/domain/Upload'

import { BaseEntity } from '../BaseEntity'
import { CompanyEntity } from '../Company'
import { LogEntity } from '../Log'

@Entity({
  name: 'uploads',
  schema: 'control',
})
export class UploadEntity extends BaseEntity<Upload> {
  @PrimaryColumn({ type: 'uuid' })
  readonly id: string

  @Column({ name: 'company_id', type: 'uuid', nullable: false })
  readonly companyID: string

  @ManyToOne(() => CompanyEntity)
  @JoinColumn([{ name: 'company_id', referencedColumnName: 'id' }])
  readonly company: CompanyEntity

  @OneToMany(() => LogEntity, (log) => log.upload)
  logs?: LogEntity[]

  @Column({ type: 'text', nullable: false })
  readonly container: string

  @Column({ name: 'file_name', type: 'text', nullable: false })
  readonly fileName: string

  @Column({ name: 'original_file_name', type: 'text', nullable: false })
  readonly originalFileName: string

  @Column({ name: 'clipper_name', type: 'text', nullable: false })
  readonly clipperName: string

  @Column({ type: 'text', nullable: false })
  readonly mime: string

  @Column({ type: 'bigint', nullable: false })
  readonly size: number

  @Column({ type: 'enum', enum: UploadStatus, nullable: false })
  readonly status: UploadStatus

  @Column({ type: 'text', nullable: true })
  readonly metadata?: string

  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  readonly createdAt: Date

  @Column({ name: 'updated_at', type: 'timestamptz', nullable: true })
  readonly updatedAt?: Date

  @Column({ name: 'task_id', type: 'text', nullable: true })
  readonly taskId?: string

  @Column({ name: 'execution_time', type: 'interval', nullable: true })
  readonly executionTime?: PostgreSQLInterval

  get model(): Upload {
    return {
      id: this.id,
      companyID: this.companyID,
      container: this.container,
      fileName: this.fileName,
      originalFileName: this.originalFileName,
      clipperName: this.clipperName,
      mime: this.mime,
      size: this.size,
      status: this.status,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      taskId: this.taskId,
      executionTime: this.executionTime,
      company: this.company?.model,
      logs: undefined,
    }
  }
}
