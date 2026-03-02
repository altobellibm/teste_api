import { Mention } from '@/domain/Mentions'
import { Column, Entity, PrimaryColumn } from 'typeorm'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'vmencoes_arr_v9',
  schema: 'public',
})
export class MentionViewEntity extends BaseEntity<Mention> {
  @PrimaryColumn({ name: 'id_post', type: 'uuid' })
  readonly postID: string

  @PrimaryColumn({ name: 'id_empresa', type: 'uuid' })
  readonly companyID: string

  @Column({ name: 'logo_canal', type: 'text' })
  readonly channelLogoID: string

  @PrimaryColumn({ name: 'id_canal', type: 'int4' })
  readonly channelInternalID: number

  @Column({ name: 'canal', type: 'varchar', length: 127 })
  readonly channelName: string

  @Column({ name: 'publicador', type: 'varchar', length: 127 })
  readonly publisher: string

  @Column({ name: 'perfil', type: 'varchar', length: 511 })
  readonly profile: string

  @Column({ name: 'publicacao', type: 'text' })
  readonly publication: string

  @Column({ name: 'titulo', type: 'text' })
  readonly title: string

  @Column({ name: 'temas_arr', type: 'text', array: true })
  readonly themes: string[]

  @Column({ name: 'id_temas_arr', type: 'int4', array: true })
  readonly themeIDs: number[]

  @Column({ name: 'tipo_publicador', type: 'text' })
  readonly publisherType: string

  @PrimaryColumn({ name: 'id_publicador', type: 'int4' })
  readonly publisherTypeID: number

  @Column({ name: 'alcance_potencial', type: 'int4' })
  readonly potentialReach: number

  @Column({ name: 'polaridade', type: 'varchar', length: 127 })
  readonly polarity: string

  @Column({ name: 'estrelas', type: 'int4' })
  readonly stars: number

  @Column({ name: 'papel', type: 'varchar', length: 127 })
  readonly role: string

  @Column({ name: 'abordagem', type: 'varchar', length: 127 })
  readonly approach: string

  @PrimaryColumn({ name: 'id_abordagem', type: 'int4' })
  readonly approachInternalID: number

  @Column({ name: 'id_grupo_tema_arr', type: 'int4', array: true })
  readonly themeGroupIDs: number[]

  @Column({ name: 'marca', type: 'varchar', length: 127 })
  readonly brand: string

  @PrimaryColumn({ name: 'id_marca', type: 'int4' })
  readonly brandInternalID: number

  @Column({ name: 'uuid_marca', type: 'uuid' })
  readonly brandID: string

  @Column({ name: 'logo_marca', type: 'uuid' })
  readonly brandLogo: string

  @Column({ name: 'hyperlink', type: 'varchar', length: 1023 })
  readonly hyperlink: string

  @PrimaryColumn({ name: 'id_fonte', type: 'int4' })
  readonly sourceInternalID: number

  @Column({ name: 'data', type: 'date' })
  readonly date: Date

  @Column({ name: 'horas_minutos', type: 'time' })
  readonly time: string

  @Column({ name: 'curtidas', type: 'int4' })
  readonly likes: number

  @Column({ name: 'comentarios', type: 'int4' })
  readonly comments: number

  @Column({ name: 'compartilhamentos', type: 'int4' })
  readonly shares: number

  @Column({ name: 'visualizacoes', type: 'int4' })
  readonly views: number

  @Column({ name: 'reacoes', type: 'int4' })
  readonly reactions: number

  @Column({ name: 'total_interacoes', type: 'int4' })
  readonly totalInteractions: number

  @Column({ name: 'id_portavoz_arr', type: 'int4', array: true })
  readonly spokespersonInternalIDs: number[]

  @Column({ name: 'portavozes_arr', type: 'text', array: true })
  readonly spokespersons: string[]

  @Column({ name: 'seguidores', type: 'int4', nullable: true, default: 0 })
  readonly followers: number

  @Column({ name: 'tem_alteracoes', type: 'boolean', default: false })
  readonly hasChanges: boolean

  @Column({ name: 'has_content_issues', type: 'boolean', default: false })
  readonly hasContentIssues: boolean

  get hasNoContent(): boolean {
    return !this.publication || this.publication.trim().length === 0
  }

  get hasTitleEqualsContent(): boolean {
    return this.title.trim() === this.publication.trim()
  }

  get model(): Mention {
    return {
      postID: this.postID,
      companyID: this.companyID,
      channelLogoID: this.channelLogoID,
      channelInternalID: this.channelInternalID,
      channelName: this.channelName,
      publisher: this.publisher,
      profile: this.profile,
      publication: this.publication,
      title: this.title,
      themes: this.themes,
      themeGroupIDs: this.themeGroupIDs,
      publisherType: this.publisherType,
      publisherTypeID: this.publisherTypeID,
      potentialReach: this.potentialReach,
      polarity: this.polarity,
      stars: this.stars,
      role: this.role,
      approach: this.approach,
      approachInternalID: this.approachInternalID,
      themeIDs: this.themeIDs,
      brand: this.brand,
      brandID: this.brandID,
      brandInternalID: this.brandInternalID,
      brandLogo: this.brandLogo,
      hyperlink: this.hyperlink,
      sourceInternalID: this.sourceInternalID,
      date: this.date,
      time: this.time,
      followers: this.followers,
      likes: this.likes,
      comments: this.comments,
      shares: this.shares,
      views: this.views,
      reactions: this.reactions,
      totalInteractions: this.totalInteractions,
      spokespersonInternalIDs: this.spokespersonInternalIDs,
      spokespersons: this.spokespersons,
      hasChanges: this.hasChanges,
      hasNoContent: this.hasNoContent,
      hasTitleEqualsContent: this.hasTitleEqualsContent,
      hasContentIssues: this.hasContentIssues,
    }
  }
}
