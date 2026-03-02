import {
  Column,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Company } from '@/domain/Company'

import { BaseEntity } from '../BaseEntity'

import { CompanyCompetitorEntity } from './CompanyCompetitor.entity'

@Entity({
  name: 'dempresa',
  schema: 'public',
})
export class CompanyEntity extends BaseEntity<Company> {
  constructor(
    internalID: number,
    name: string,
    hasCompetitors: boolean,
    id: string,
    keywords: string,
    isGovernmental: boolean,
    systemLogoID: string,
    reportLogoID: string,
    companyCompetitors?: CompanyCompetitorEntity[],
    companyOwner?: CompanyCompetitorEntity,
    considerFavorability?: boolean,
    excludedFavorabilityDataSources?: number[],
  ) {
    super()

    this.internalID = internalID
    this.name = name
    this.hasCompetitors = hasCompetitors
    this.id = id
    this.keywords = keywords
    this.isGovernmental = isGovernmental
    this.systemLogoID = systemLogoID
    this.reportLogoID = reportLogoID
    this.companyCompetitors = companyCompetitors
    this.companyOwner = companyOwner
    this.considerFavorability = considerFavorability ?? false
    this.excludedFavorabilityDataSources = excludedFavorabilityDataSources ?? []
  }

  @PrimaryGeneratedColumn({ name: 'dtempresa', type: 'int4' })
  readonly internalID: number

  @Column({ name: 'tuuid', type: 'uuid', unique: true, nullable: false })
  readonly id: string

  @Column({ name: 'nome', type: 'varchar', length: 255, nullable: false })
  readonly name: string

  @Column({ name: 'empresagovernamental', type: 'bool', nullable: true })
  readonly isGovernmental: boolean

  @Column({ name: 'possuiconcorrente', type: 'bool', nullable: true })
  readonly hasCompetitors: boolean

  @Column({ name: 'keywordsempresa', type: 'text', nullable: true })
  readonly keywords: string

  @Column({ name: 'logo_sistema', type: 'uuid', nullable: true })
  readonly systemLogoID: string

  @Column({ name: 'logo_relatorio', type: 'uuid', nullable: true })
  readonly reportLogoID: string

  @Column({
    name: 'considerar_favorabilidade',
    type: 'bool',
    nullable: true,
    default: false,
  })
  readonly considerFavorability: boolean

  @Column({
    name: 'excluded_favorability_datasources',
    type: 'int4',
    array: true,
    nullable: true,
    default: () => 'ARRAY[]::integer[]',
  })
  readonly excludedFavorabilityDataSources: number[]

  @OneToMany(() => CompanyCompetitorEntity, (competitor) => competitor.company)
  readonly companyCompetitors?: CompanyCompetitorEntity[]

  @OneToOne(
    () => CompanyCompetitorEntity,
    (competitor) => competitor.competitor,
  )
  readonly companyOwner?: CompanyCompetitorEntity

  get model(): Company {
    return {
      id: this.id,
      internalID: this.internalID,
      name: this.name,
      systemLogoID: this.systemLogoID,
      reportLogoID: this.reportLogoID,
      keywords: this.keywords,
      isGovernmental: this.isGovernmental,
      hasCompetitors: this.hasCompetitors,
      considerFavorability: this.considerFavorability,
      excludedFavorabilityDataSources: this.excludedFavorabilityDataSources,
      /* Relationship */
      competitors: this.companyCompetitors?.map(
        (competitor) => competitor.model,
      ),
      owner: this.companyOwner?.company.model,
    }
  }
}
