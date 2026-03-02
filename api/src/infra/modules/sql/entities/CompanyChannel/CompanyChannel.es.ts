import { EntitySchema } from 'typeorm'

import { CompanyChannel } from '@/domain/Channel'

export const CompanyChannelES = new EntitySchema<CompanyChannel>({
  name: 'CompanyChannel',
  tableName: 'dempcanal',
  schema: 'public',
  columns: {
    channelInternalID: {
      name: 'idcanal',
      type: 'int4',
      nullable: false,
      primary: true,
    },
    companyInternalID: {
      name: 'idempresa',
      type: 'int4',
      nullable: false,
      primary: true,
    },
    id: { name: 'tuuid', type: 'uuid', nullable: false, unique: true },
    nick: { name: 'nick', type: 'varchar', length: 127, nullable: false },
    url: { name: 'url', type: 'varchar', length: 127, nullable: false },
  },
})
