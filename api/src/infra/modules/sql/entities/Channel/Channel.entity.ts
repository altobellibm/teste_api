import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Channel } from '@/domain/Channel'
import { BaseEntity } from '../BaseEntity'
import { BlobEntity } from '../Blob'

@Entity({
  name: 'dcanal',
  schema: 'public',
})
export class ChannelEntity extends BaseEntity<Channel> {
  @PrimaryGeneratedColumn({
    name: 'idcanal',
    type: 'int4',
  })
  readonly internalID: number

  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
  })
  readonly companyInternalID: number

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  readonly id: string

  @ManyToOne(() => ChannelEntity, { eager: false })
  @JoinColumn([{ name: 'idcanalpai', referencedColumnName: 'internalID' }])
  readonly father?: ChannelEntity

  @Column({ name: 'tipocanal', type: 'varchar', length: 127, nullable: false })
  readonly name: string

  @Column({ name: 'linkmidia', type: 'varchar', length: 127, nullable: true })
  readonly mediaLink: string

  @Column({ name: 'peso', type: 'float', nullable: false })
  readonly weight: number

  @Column({ name: 'veiculo', type: 'varchar', length: 45, nullable: true })
  readonly vehicle: string

  @Column({ name: 'regiao', type: 'varchar', length: 45, nullable: true })
  readonly region?: string

  @Column({ name: 'estado', type: 'varchar', length: 2, nullable: true })
  readonly state?: string

  @Column({ name: 'pais', type: 'varchar', length: 127, nullable: true })
  readonly country?: string

  @Column({ name: 'tier', type: 'varchar', length: 45, nullable: true })
  readonly tier?: string

  @Column({ name: 'tier_peso', type: 'smallint', nullable: true })
  readonly tierWeight?: number

  @Column({ name: 'thumbnail', type: 'uuid', nullable: true })
  readonly thumbnailID: string

  @ManyToOne(() => BlobEntity, { eager: true })
  @JoinColumn([{ name: 'thumbnail', referencedColumnName: 'id' }])
  readonly thumbnail: BlobEntity

  @Column({ name: 'logo_circular', type: 'uuid', nullable: true })
  readonly roundedLogoID: string

  @ManyToOne(() => BlobEntity, { eager: true })
  @JoinColumn([{ name: 'logo_circular', referencedColumnName: 'id' }])
  readonly circledLogo: BlobEntity

  @Column({ name: 'preco', type: 'float', nullable: true })
  readonly price?: number

  @Column({ name: 'datai', type: 'date', nullable: false })
  readonly startDate: Date

  @Column({ name: 'dataf', type: 'date', nullable: true })
  readonly endDate?: Date

  get model(): Channel {
    const channel: Channel = {
      id: this.id,
      internalID: this.internalID,
      companyInternalID: this.companyInternalID,
      thumbnailID: this.thumbnailID,
      roundedLogoID: this.roundedLogoID,
      name: this.name,
      mediaLink: this.mediaLink,
      weight: this.weight,
      vehicle: this.vehicle,
      region: this.region,
      state: this.state,
      country: this.country,
      tier: this.tier,
      tierWeight: this.tierWeight,
      price: this.price,
      startDate: this.startDate,
      endDate: this.endDate,

      thumbnail: this.thumbnail?.model,
      roundedLogo: this.circledLogo?.model,
    }
    return channel
  }
}
