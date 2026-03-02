import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { CompanyUser, CompanyUserFull } from '@/domain/CompanyUsers'
import { UserEntity } from '../User'

@Entity({
  name: 'company_users',
  schema: 'control',
})
export class CompanyUserEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  readonly userID: string

  @ManyToOne(() => UserEntity, { eager: false })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  readonly userEntity: UserEntity

  @Column({ name: 'company_id', type: 'uuid', nullable: false })
  readonly companyID: string

  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  readonly createdAt: Date

  static buildFull(input: any): CompanyUserFull {
    return {
      id: input.id,
      userID: input.user_id,
      userName: input.name,
      userEmail: input.email,
      userProfilePic: input.picture_path,
      companyID: input.company_id,
      companyName: input.company_name,
      regions: input.regions,
      linkedDate: input.linked_date,
    } as CompanyUserFull
  }

  get model(): CompanyUser {
    return {
      id: this.id,
      userID: this.userID,
      companyID: this.companyID,
      createdAt: this.createdAt,
    }
  }
}
