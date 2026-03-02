import { PostTheme } from '@/domain/Post'
import { Entity, PrimaryColumn } from 'typeorm'

@Entity({
  name: 'ctemasdepost',
  schema: 'public',
})
export class PostThemeEntity {
  constructor(
    postID: string,
    companyInternalID: number,
    themeInternalID: number,
    brandInternalID: number,
  ) {
    this.postID = postID
    this.companyInternalID = companyInternalID
    this.themeInternalID = themeInternalID
    this.brandInternalID = brandInternalID
  }

  @PrimaryColumn({ name: 'idpost', type: 'uuid', nullable: false })
  readonly postID: string

  @PrimaryColumn({ name: 'idempresa', type: 'int4', nullable: false })
  readonly companyInternalID: number

  @PrimaryColumn({ name: 'idtema', type: 'int4', nullable: false })
  readonly themeInternalID: number

  @PrimaryColumn({ name: 'idmarca', type: 'int4', nullable: false })
  readonly brandInternalID: number

  static fromModel(model: PostTheme): PostThemeEntity {
    return new PostThemeEntity(
      model.postID,
      model.companyInternalID,
      model.themeInternalID,
      model.brandInternalID,
    )
  }
}
