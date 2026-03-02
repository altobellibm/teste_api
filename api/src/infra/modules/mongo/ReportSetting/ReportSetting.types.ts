import { ObjectId } from 'mongodb'

import { KeyValueObject } from '@/domain/ReportSetting'

export type SlideMDB = {
  slideID: ObjectId
  thumbnail?: string
  var_param?: VarParam
  customize: boolean
  custom_options?: CustomOptionsMDB
}

export type VarParam = {
  remove_themes?: number[]
  idconstraint?: number
}

export type CustomOptionsMDB = {
  id_screen: string
  remove_themes?: KeyValueObject[]
  idconstraint?: KeyValueObject[]
}
