import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'

import { Session } from '@/domain/Session'

import { UserEntity } from '../User'

@Entity({
  schema: 'control',
  name: 'sessions',
})
export class SessionEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @ManyToOne(() => UserEntity, { eager: true })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  readonly userEntity: UserEntity

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  readonly userID: string

  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  readonly createdAt: Date

  @Column({ name: 'expired_at', type: 'timestamptz', nullable: true })
  readonly expiredAt?: Date

  get model(): Session {
    const session = {
      id: this.id,
      user: this.userEntity.model,
      userID: this.userID,
      createdAt: this.createdAt,
      expiredAt: this.expiredAt,
    }
    return session
  }
}
