import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm'

import { User, UserRegion, UserRole, UserStatus } from '@/domain/User'
import { CompanyUserEntity } from '../CompanyUser/CompanyUser.entity'

@Entity({
  schema: 'control',
  name: 'users',
})
export class UserEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({ name: 'email', type: 'text', unique: true, nullable: false })
  readonly email: string

  @Column({ name: 'name', type: 'text', unique: true, nullable: false })
  readonly name: string

  @Column({
    name: 'picture_path',
    type: 'varchar',
    length: 257,
    nullable: false,
  })
  readonly profilePic: string

  @Column({ name: 'role', type: 'enum', enum: UserRole, nullable: false })
  readonly role: UserRole

  @Column({ name: 'status', type: 'enum', enum: UserStatus, nullable: false })
  readonly status: UserStatus

  @Column({
    name: 'regions',
    type: 'enum',
    enum: UserRegion,
    array: true,
    nullable: true,
  })
  readonly regions?: UserRegion[]

  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  readonly createdAt: Date

  @Column({ name: 'updated_at', type: 'timestamptz', nullable: true })
  readonly updatedAt?: Date

  @OneToMany(() => CompanyUserEntity, (companyUser) => companyUser.userEntity, {
    eager: true,
  })
  readonly companyUsers?: CompanyUserEntity[]

  constructor(
    id: string,
    email: string,
    name: string,
    profilePic: string,
    role: UserRole,
    status: UserStatus,
    regions: UserRegion[],
    createdAt: Date,
    updatedAt?: Date,
  ) {
    this.id = id
    this.email = email
    this.name = name
    this.profilePic = profilePic
    this.role = role
    this.status = status
    this.regions = regions
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }

  static build(input: any): User {
    return {
      id: input.id,
      email: input.email,
      name: input.name,
      profilePic: input.picture_path,
      role: input.role,
      status: input.status,
      regions: input.regions,
      createdAt: input.created_at,
      updatedAt: input.updated_at,
    }
  }

  get model(): User {
    return {
      id: this.id,
      name: this.name,
      profilePic: this.profilePic,
      email: this.email,
      role: this.role,
      status: this.status,
      regions: this.regions,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      companyIDs: this.companyUsers?.map((item) => item.companyID),
    }
  }
}
