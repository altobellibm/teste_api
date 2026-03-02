import { PromisedResult } from './shared'

export type KeyValueObject = { [key: number]: string }

export type ReportSetting = {
  id: string
  companyInternalID: number
  socialNetwork: ReportSlide
  press: ReportSlide
  note: string
}

export type ReportSlide = {
  monthly: Slide[]
  daily: Slide[]
}

export type Slide = {
  slideID: string
  slideImage?: string
  param?: SlideParam
  customize: boolean
  customOptions?: CustomOption
}

export type SlideParam = {
  removeThemes?: number[]
  constraintID?: number
}

export type CustomOption = {
  screenID: string
  removeThemes?: KeyValueObject[]
  constraintIDs?: KeyValueObject[]
}

export type UpdateInput = {
  settingID: string
  companyInternalID: number
  slideID: string
  screenID: string
  monitoringType: string
  dataSourceType: string
  removedThemes?: number[]
  spokeperson?: number
}

export interface ReportSettingsDAO {
  fetch(id: string): PromisedResult<ReportSetting>
  update(input: UpdateInput): PromisedResult<void>
}
