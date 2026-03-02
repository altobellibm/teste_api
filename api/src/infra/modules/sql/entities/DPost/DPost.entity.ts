import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({ name: 'dpost', schema: 'public' })
export class DPostEntity {
  @PrimaryColumn({ name: 'idpost', type: 'uuid', nullable: false })
  readonly id: string

  @PrimaryColumn({ name: 'idempresa', type: 'int4', nullable: false })
  readonly companyInternalID: number

  @Column({ name: 'titulo', type: 'varchar', length: 255, nullable: true })
  readonly title: string

  @Column({ name: 'conteudo', type: 'text', nullable: false })
  readonly content: string

  @Column({ name: 'idpolaridade', type: 'int4', nullable: false })
  readonly polarityInternalID: number

  @Column({ name: 'idplat', type: 'varchar', length: 127, nullable: false })
  readonly platformID: string

  @Column({ name: 'ididioma', type: 'int4', nullable: false })
  readonly languageID: number

  @Column({ name: 'link', type: 'varchar', length: 1023, nullable: false })
  readonly link: string

  @Column({ name: 'nick', type: 'varchar', length: 127, nullable: false })
  readonly nick: string

  @Column({ name: 'nome', type: 'varchar', length: 511, nullable: true })
  readonly name: string

  @Column({ name: 'idgenero', type: 'int4', nullable: false })
  readonly genderID: number
}
