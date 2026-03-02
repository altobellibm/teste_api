import { Post } from '@/domain/Post'
import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({
  name: 'fpost',
  schema: 'public',
})
export class PostEntity {
  constructor(
    id: string,
    companyInternalID: number,
    polarityInternalID: number,
    roleInternalID: number,
    approachInternalID: number,
  ) {
    this.id = id
    this.companyInternalID = companyInternalID
    this.polarityInternalID = polarityInternalID
    this.roleInternalID = roleInternalID
    this.approachInternalID = approachInternalID
  }

  @PrimaryColumn({ name: 'idpost', type: 'uuid', nullable: false })
  readonly id: string

  @PrimaryColumn({ name: 'idempresa', type: 'int4', nullable: false })
  readonly companyInternalID: number

  @Column({ name: 'idpolaridade', type: 'int4', nullable: false })
  readonly polarityInternalID: number

  @Column({ name: 'idpapel', type: 'int4', nullable: false })
  readonly roleInternalID: number

  @Column({ name: 'idabordagem', type: 'int4', nullable: false })
  readonly approachInternalID: number

  static fromModel(model: Post): PostEntity {
    return new PostEntity(
      model.id,
      model.companyInternalID,
      model.polarityInternalID,
      model.roleInternalID,
      model.approachInternalID,
    )
  }
}
