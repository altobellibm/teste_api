import { KeyMessage } from '@/domain/KeyMessage'
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { CompanyEntity } from '../Company'
import { DataSourceEntity } from '../DataSource'

@Entity({ name: 'dmensagemchave', schema: 'public' })
@Unique('dmensagemchave_unique', [
  'companyInternalID',
  'message',
  'dataSourceID',
])
export class KeyMessageEntity {
  @PrimaryGeneratedColumn({
    name: 'message_order',
    type: 'int4',
  })
  messageOrder: number

  @Column({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
  })
  companyInternalID: number

  @ManyToOne(() => CompanyEntity, { eager: true })
  @JoinColumn([{ name: 'idempresa', referencedColumnName: 'internalID' }])
  readonly companyEntity: CompanyEntity

  @Column({
    name: 'message',
    type: 'varchar',
    length: 127,
    nullable: false,
  })
  message: string

  @Column({ name: 'rules', type: 'text', nullable: false })
  rules: string

  @Column({ name: 'exclusion_rules', type: 'text', nullable: true })
  exclusionRules: string | null

  @Column({ name: 'iddatasource', type: 'int2', nullable: false })
  readonly dataSourceID: number

  @ManyToOne(() => DataSourceEntity, { eager: true })
  @JoinColumn([{ name: 'iddatasource', referencedColumnName: 'id' }])
  readonly dataSource: DataSourceEntity

  @Column({
    name: 'datai',
    type: 'date',
    nullable: false,
    default: () => 'CURRENT_DATE',
  })
  startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  endDate: Date | null

  get isActive(): boolean {
    if (!this.endDate) {
      return true
    }
    return false
  }

  get model(): KeyMessage {
    if (!this.dataSource) {
      throw new Error('DataSource relation must be loaded for KeyMessage')
    }

    return {
      companyInternalID: this.companyInternalID,
      message: this.message,
      rules: this.rules,
      exclusionRules: this.exclusionRules ?? '',
      messageOrder: this.messageOrder,
      dataSourceID: this.dataSourceID,
      dataSource: this.dataSource.model,
      startDate: this.startDate,
      endDate: this.endDate,
      isActive: this.isActive,
      company: this.companyEntity?.model ?? {
        internalID: this.companyInternalID,
        id: '',
        name: '',
        description: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        healthCheck: undefined,
      },
    }
  }
}
