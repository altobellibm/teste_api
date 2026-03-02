import { Document, WithId } from 'mongodb'

import {
  CustomOption,
  ReportSetting,
  ReportSlide,
  Slide,
  SlideParam,
} from '@/domain/ReportSetting'
import { CustomOptionsMDB, SlideMDB, VarParam } from './ReportSetting.types'

export function toReportSettingModel(input: WithId<Document>): ReportSetting {
  return {
    id: input._id.toString(),
    companyInternalID: input.idempresa,
    socialNetwork: toReportSlideModel(input.socialnet),
    press: toReportSlideModel(input.newspaper),
    note: input.note,
  }
}

function toReportSlideModel(input: any): ReportSlide {
  return {
    monthly: input.monthly.map((item: SlideMDB) => toSlideModel(item)),
    daily: input.daily.map((item: SlideMDB) => toSlideModel(item)),
  }
}

function toSlideModel(input: SlideMDB): Slide {
  return {
    slideID: input.slideID.toString(),
    param: toSlideParamModel(input.var_param),
    customize: input.customize,
    slideImage: input.thumbnail,
    customOptions: toSlideCustomOptionsModel(input.custom_options),
  }
}

function toSlideParamModel(input?: VarParam): SlideParam | undefined {
  if (!input) return
  return {
    removeThemes: input.remove_themes,
    constraintID: input.idconstraint,
  }
}

function toSlideCustomOptionsModel(
  input?: CustomOptionsMDB,
): CustomOption | undefined {
  if (!input) return
  return {
    screenID: input.id_screen,
    constraintIDs: input.idconstraint,
    removeThemes: input.remove_themes,
  }
}
