import { Blob } from '@/domain/BlobContent'
import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({
  name: 'blob_content',
  schema: 'control',
})
export class BlobEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid', nullable: false })
  readonly id: string

  @Column({ name: 'content', type: 'bytea', nullable: false })
  readonly content: Buffer

  @Column({ name: 'mime', type: 'text', nullable: false })
  readonly mime: string

  get model(): Blob {
    return {
      id: this.id,
      content: this.content,
      mime: this.mime,
    }
  }
}
