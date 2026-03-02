import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'
import { Log } from '@/domain/Log'
import { BaseEntity } from '../BaseEntity'
import { UploadEntity } from '../Upload'

@Entity({
  name: 'logs',
  schema: 'control',
})
export class LogEntity extends BaseEntity<Log> {
  @PrimaryColumn({ name: 'uploadid', type: 'uuid' })
  uploadid: string

  @PrimaryColumn({ name: 'company_id', type: 'uuid' })
  company_id: string

  @PrimaryColumn({ name: 'idpost', type: 'uuid' })
  idpost: string

  @Column({ name: 'nomecanal', type: 'varchar', length: 127, nullable: true })
  nomecanal?: string

  @Column({ type: 'jsonb', nullable: false })
  tupla: any

  @Column({ type: 'varchar', length: 127, nullable: false })
  clipadora: string

  @Column({ type: 'varchar', length: 127, nullable: false })
  log: string

  @Column({ type: 'text', nullable: true })
  traceback?: string

  @ManyToOne(() => UploadEntity, (upload) => upload.logs)
  @JoinColumn([
    { name: 'uploadid', referencedColumnName: 'id' },
    { name: 'company_id', referencedColumnName: 'companyID' },
  ])
  upload: UploadEntity

  get model(): Log {
    return {
      channelName: this.nomecanal,
      clipperName: this.clipadora,
      companyID: this.company_id,
      log: this.log,
      postID: this.idpost,
      traceback: this.traceback,
      tuple: this.tupla,
      uploadID: this.uploadid,
    }
  }
}
