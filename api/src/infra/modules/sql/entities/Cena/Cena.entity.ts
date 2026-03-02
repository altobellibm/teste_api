import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm'
import { DataSourceEntity } from '../DataSource'
import { CompanyEntity } from '../Company'
import { Cena } from '@/domain/Cena'

@Entity({ name: 'icena_parametros', schema: 'control' })
@Unique('icena_parametros_unique', ['companyID', 'dataSourceID'])
export class CenaEntity {
  @PrimaryColumn({
    name: 'idempresa',
    type: 'int4',
    nullable: false,
    primary: true,
  })
  companyID: number

  @ManyToOne(() => CompanyEntity, { eager: true })
  @JoinColumn([{ name: 'idempresa', referencedColumnName: 'internalID' }])
  readonly companyEntity: CompanyEntity

  @PrimaryColumn({
    name: 'iddatasource',
    type: 'int2',
    nullable: false,
    primary: true,
  })
  dataSourceID: number

  @ManyToOne(() => DataSourceEntity, { eager: true })
  @JoinColumn([{ name: 'iddatasource', referencedColumnName: 'id' }])
  dataSource: DataSourceEntity | null

  @Column({ name: 'peso_interacoes', type: 'double precision' })
  weightInteractions: number

  @Column({ name: 'pontos_like_ate_p95', type: 'float' })
  likePointsP95: number

  @Column({ name: 'pontos_like_entre_p95_p99', type: 'float' })
  likePointsP95ToP99: number

  @Column({ name: 'pontos_like_maior_igual_p99', type: 'float' })
  likePointsGteP99: number

  @Column({ name: 'pontos_cc_ate_p95', type: 'float' })
  commentSharePointsP95: number

  @Column({ name: 'pontos_cc_entre_p95_p99', type: 'float' })
  commentSharePointsP95ToP99: number

  @Column({ name: 'pontos_cc_maior_igual_p99', type: 'float' })
  commentSharePointsGteP99: number

  @Column({ name: 'peso_abordagem', type: 'float', nullable: false })
  approachWeight: number

  @Column({ name: 'peso_veiculo', type: 'float' })
  vehicleWeight: number

  @Column({
    name: 'peso_variaveis_complementares',
    type: 'float',
    nullable: false,
  })
  complementaryVariablesWeight: number

  @Column({ name: 'peso_mensagem_chave', type: 'float', nullable: false })
  keyMessageWeight: number

  @Column({ name: 'peso_ultraperformance', type: 'float' })
  ultraPerformanceWeight: number

  @Column({ name: 'peso_formato', type: 'float' })
  formatWeight: number

  @Column({ name: 'peso_tier', type: 'float' })
  tierWeight: number

  @Column({ name: 'peso_porta_voz', type: 'float' })
  spokespersonWeight: number

  @Column({ name: 'peso_mencao_titulo', type: 'float' })
  titleMentionWeight: number

  get model(): Cena {
    return {
      companyID: this.companyID,
      dataSourceID: this.dataSourceID,
      weightInteractions: this.weightInteractions,
      likePointsP95: this.likePointsP95,
      likePointsP95ToP99: this.likePointsP95ToP99,
      likePointsGteP99: this.likePointsGteP99,
      commentSharePointsP95: this.commentSharePointsP95,
      commentSharePointsP95ToP99: this.commentSharePointsP95ToP99,
      commentSharePointsGteP99: this.commentSharePointsGteP99,
      approachWeight: this.approachWeight,
      vehicleWeight: this.vehicleWeight,
      complementaryVariablesWeight: this.complementaryVariablesWeight,
      keyMessageWeight: this.keyMessageWeight,
      ultraPerformanceWeight: this.ultraPerformanceWeight,
      formatWeight: this.formatWeight,
      tierWeight: this.tierWeight,
      spokespersonWeight: this.spokespersonWeight,
      titleMentionWeight: this.titleMentionWeight,
      dataSource: this.dataSource?.model ?? undefined,
      company: this.companyEntity?.model ?? {
        internalID: this.companyID,
        id: '',
        name: '',
        description: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        healthCheck: undefined,
      },
    }
  }
}
