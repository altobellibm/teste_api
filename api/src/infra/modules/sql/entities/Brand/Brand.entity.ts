import { Brand } from '@/domain/Brand'
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { BlobEntity } from '../Blob'
import { CompanyEntity } from '../Company'

@Entity({ name: 'dmarca', schema: 'public' })
export class BrandEntity {
  @PrimaryGeneratedColumn({
    name: 'idmarca',
    type: 'int4',
  })
  internalID: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
    primary: true,
  })
  companyInternalID: number

  @ManyToOne(() => CompanyEntity, { eager: true })
  @JoinColumn([{ name: 'idempresa', referencedColumnName: 'internalID' }])
  readonly companyEntity: CompanyEntity

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  id: string

  @Column({ name: 'marca', type: 'varchar', length: 127, nullable: false })
  name: string

  @Column({ name: 'logo_sistema', type: 'uuid', nullable: true })
  systemLogoID: string

  @ManyToOne(() => BlobEntity, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn([{ name: 'logo_sistema', referencedColumnName: 'id' }])
  readonly systemLogoEntity: BlobEntity

  @Column({ name: 'logo_relatorio', type: 'uuid', nullable: true })
  reportLogoID: string

  @ManyToOne(() => BlobEntity, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn([{ name: 'logo_relatorio', referencedColumnName: 'id' }])
  readonly reportLogoEntity: BlobEntity

  get model(): Brand {
    return {
      internalID: this.internalID,
      companyInternalID: this.companyInternalID,
      id: this.id,
      name: this.name,
      reportLogoID: this.reportLogoID,
      systemLogoID: this.systemLogoID,
      company: this.companyEntity?.model,
      reportLogo: this.reportLogoEntity?.model,
      systemLogo: this.systemLogoEntity?.model,
    }
  }
}
