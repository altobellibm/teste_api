import {
  FilterConfig,
  FilterConfigType,
  FilterConfigParameters,
} from '@/domain/FilterConfig'
import { Column, Entity, PrimaryColumn } from 'typeorm'
import { BaseEntity } from '../BaseEntity'

@Entity({
  name: 'filter_config',
  schema: 'public',
})
export class FilterConfigEntity extends BaseEntity<FilterConfig> {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  readonly id: string

  @Column({ name: 'user_id', type: 'uuid' })
  readonly userID: string

  @Column({ name: 'company_id', type: 'uuid' })
  readonly companyID: string

  @Column({ name: 'name', type: 'varchar', length: 255 })
  readonly name: string

  @Column({ name: 'type', type: 'varchar', length: 50 })
  readonly type: FilterConfigType

  @Column({ name: 'created', type: 'timestamp with time zone' })
  readonly created: Date

  @Column({ name: 'updated', type: 'timestamp with time zone' })
  readonly updated: Date

  @Column({ name: 'parameters', type: 'jsonb' })
  readonly parameters: FilterConfigParameters

  get model(): FilterConfig {
    return {
      id: this.id,
      userID: this.userID,
      companyID: this.companyID,
      name: this.name,
      type: this.type,
      created: this.created,
      updated: this.updated,
      parameters: this.parameters,
    }
  }

  static build(data: Partial<FilterConfigEntity>): FilterConfig {
    return {
      id: data.id!,
      userID: data.userID!,
      companyID: data.companyID!,
      name: data.name!,
      type: data.type!,
      created: data.created!,
      updated: data.updated!,
      parameters: data.parameters!,
    }
  }
}
