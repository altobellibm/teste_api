import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity({ name: 'historico_auditoria', schema: 'public' })
export class AuditHistoryEntity {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int4' })
  id!: number

  @Column({ name: 'tuuid', type: 'uuid' })
  tuuid!: string

  @Column({ name: 'tipo_entidade', type: 'text' })
  entityType!: string

  @Column({ name: 'chave_entidade', type: 'jsonb' })
  entityPK!: Record<string, any>

  @Column({ name: 'id_entidade_texto', type: 'text', nullable: true })
  entityTextId?: string | null

  @Column({ name: 'acao', type: 'text' })
  action!: string

  @Column({ name: 'data_alteracao', type: 'timestamp' })
  changedAt!: Date

  @Column({ name: 'alterado_por', type: 'uuid', nullable: true })
  changedBy?: string | null

  @Column({ name: 'usuario_alteracao', type: 'text', nullable: true })
  changedByUsername?: string | null

  @Column({
    name: 'campos_alterados',
    type: 'text',
    array: true,
    nullable: true,
  })
  changedFields?: string[] | null

  @Column({ name: 'diferenca', type: 'jsonb', nullable: true })
  diff?: Record<string, { old: any; new: any }> | null

  @Column({ name: 'versao', type: 'int4', default: 1 })
  version!: number

  toModel() {
    return {
      id: this.id,
      tuuid: this.tuuid,
      entityType: this.entityType,
      entityPK: this.entityPK,
      entityTextId: this.entityTextId ?? null,
      action: this.action,
      changedAt: this.changedAt,
      changedBy: this.changedBy ?? null,
      changedByUsername: this.changedByUsername ?? null,
      changedFields: this.changedFields ?? null,
      diff: this.diff ?? null,
      version: this.version,
    }
  }
}
